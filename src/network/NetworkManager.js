import * as THREE from 'three';
import { Peer } from 'https://esm.sh/peerjs@1.5.4';

export class NetworkManager {
    constructor(scene, world, hud) {
        this.scene = scene;
        this.world = world;
        this.hud = hud;

        this.playerName = this._resolvePlayerName();
        this.peer = null;
        this.isHost = false;
        this.roomId = null;

        // Host 用來存放所有連線中的 Client
        this.hostConnections = new Map();
        // Client 用來存放連向 Host 的連線
        this.hostConn = null;

        // 存放其他玩家的 3D 模型 { mesh, nameSprite, targetPos, targetYaw }
        this.remotePlayers = new Map();

        this.syncTimer = 0;
        this.onNameReady?.(this.playerName);
    }

    /**
     * 優先從總站跳轉網址參數 ?player=名稱 讀取，其次嘗試同網域 localStorage
     */
    _resolvePlayerName() {
        const params = new URLSearchParams(window.location.search);
        const fromUrl = params.get('player') || params.get('name') || params.get('user');
        if (fromUrl && fromUrl.trim()) {
            return fromUrl.trim().slice(0, 16);
        }

        const storageKeys = ['game67_username', 'username', 'playerName', 'nickname', 'user'];
        for (const key of storageKeys) {
            try {
                const val = localStorage.getItem(key);
                if (val && val.trim() && val.length <= 24) {
                    return val.trim().slice(0, 16);
                }
            } catch (_) {
                // 忽略跨域或禁用 storage 的情況
            }
        }

        return `Player_${Math.floor(100 + Math.random() * 900)}`;
    }

    /**
     * 建立房間 (成為房主)
     */
    createRoom(customRoomCode) {
        const code = (customRoomCode || 'main').trim().toLowerCase().replace(/[^a-z0-9-_]/g, '');
        this.roomId = `game67-mc-${code}`;
        this.isHost = true;

        this.peer = new Peer(this.roomId);

        this.peer.on('open', (id) => {
            this.hud.showToast(`🌐 已建立房間：${code}（等待玩家加入）`, 3000);
            console.log('[MP] Host ready, roomId:', id);
        });

        this.peer.on('connection', (conn) => {
            conn.on('open', () => {
                this.hostConnections.set(conn.peer, conn);
                this.hud.showToast(`👋 新玩家正在連線...`);
            });

            conn.on('data', (data) => {
                this._handleIncomingData(conn.peer, data);
                // Host 負責把收到的訊息轉發給其他所有玩家
                this._broadcastFromHost(data, conn.peer);
            });

            conn.on('close', () => {
                this.hostConnections.delete(conn.peer);
                this._removeRemotePlayer(conn.peer);
            });
        });

        this.peer.on('error', (err) => {
            console.warn('[MP] Peer error:', err);
            this.hud.showToast(`⚠️ 房間錯誤：${err.type}`, 3000);
        });
    }

    /**
     * 加入房間 (成為訪客)
     */
    joinRoom(customRoomCode) {
        const code = (customRoomCode || 'main').trim().toLowerCase().replace(/[^a-z0-9-_]/g, '');
        this.roomId = `game67-mc-${code}`;
        this.isHost = false;

        this.peer = new Peer();

        this.peer.on('open', () => {
            const conn = this.peer.connect(this.roomId, { reliable: true });
            this.hostConn = conn;

            conn.on('open', () => {
                this.hud.showToast(`✅ 已成功加入房間：${code}！`, 3000);
                // 立刻告知房主自己的名稱
                this.send({ type: 'join', id: this.peer.id, name: this.playerName });
            });

            conn.on('data', (data) => {
                this._handleIncomingData(data.id || this.roomId, data);
            });

            conn.on('close', () => {
                this.hud.showToast('🔌 與房主中斷連線');
            });
        });

        this.peer.on('error', (err) => {
            console.warn('[MP] Join error:', err);
            this.hud.showToast(`⚠️ 加入失敗：${err.type}`, 3000);
        });
    }

    send(payload) {
        if (!this.peer) return;
        payload.id = this.peer.id;
        payload.name = this.playerName;

        if (this.isHost) {
            this._broadcastFromHost(payload, null);
        } else if (this.hostConn && this.hostConn.open) {
            this.hostConn.send(payload);
        }
    }

    _broadcastFromHost(data, excludePeerId) {
        for (const [peerId, conn] of this.hostConnections.entries()) {
            if (peerId !== excludePeerId && conn.open) {
                conn.send(data);
            }
        }
    }

    /**
     * 廣播方塊放置 / 破壞事件
     */
    broadcastBlockChange(x, y, z, blockId) {
        if (!this.peer) return;
        this.send({
            type: 'block',
            x: Math.floor(x),
            y: Math.floor(y),
            z: Math.floor(z),
            blockId
        });
    }

    _handleIncomingData(senderId, data) {
        if (!data || data.id === this.peer?.id) return;
        const pid = data.id || senderId;

        if (data.type === 'join') {
            this._ensureRemotePlayer(pid, data.name || 'Player');
            this.hud.showToast(`🎮 ${data.name || '玩家'} 加入了世界！`);
        } else if (data.type === 'move') {
            const rp = this._ensureRemotePlayer(pid, data.name || 'Player');
            rp.targetPos.set(data.x, data.y, data.z);
            rp.targetYaw = data.yaw;
        } else if (data.type === 'block') {
            // 直接修改本地世界方塊（不再次廣播，避免無限迴圈）
            this.world.setBlock(data.x, data.y, data.z, data.blockId);
        }
    }

    _createNameSprite(text) {
        const canvas = document.createElement('canvas');
        canvas.width = 256;
        canvas.height = 64;
        const ctx = canvas.getContext('2d');

        ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
        ctx.fillRect(16, 12, 224, 40);

        ctx.font = 'bold 26px sans-serif';
        ctx.fillStyle = '#FFFFFF';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(text, 128, 33);

        const tex = new THREE.CanvasTexture(canvas);
        const mat = new THREE.SpriteMaterial({ map: tex, transparent: true });
        const sprite = new THREE.Sprite(mat);
        sprite.scale.set(2.2, 0.55, 1);
        sprite.position.set(0, 2.35, 0);
        return sprite;
    }

    _ensureRemotePlayer(id, name) {
        if (this.remotePlayers.has(id)) {
            return this.remotePlayers.get(id);
        }

        const group = new THREE.Group();

        // 身體
        const body = new THREE.Mesh(
            new THREE.BoxGeometry(0.55, 0.75, 0.35),
            new THREE.MeshLambertMaterial({ color: 0x3B82F6 })
        );
        body.position.set(0, 1.05, 0);
        group.add(body);

        // 頭部
        const head = new THREE.Mesh(
            new THREE.BoxGeometry(0.45, 0.45, 0.45),
            new THREE.MeshLambertMaterial({ color: 0xFCD34D })
        );
        head.position.set(0, 1.65, 0);
        group.add(head);

        // 雙腳
        const legMat = new THREE.MeshLambertMaterial({ color: 0x1E3A8A });
        const legL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.65, 0.25), legMat);
        legL.position.set(-0.14, 0.33, 0);
        const legR = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.65, 0.25), legMat);
        legR.position.set(0.14, 0.33, 0);
        group.add(legL, legR);

        // 頭頂玩家名稱標籤
        const nameSprite = this._createNameSprite(name);
        group.add(nameSprite);

        this.scene.add(group);

        const rp = {
            mesh: group,
            name,
            targetPos: new THREE.Vector3(16, 20, 16),
            targetYaw: 0
        };
        this.remotePlayers.set(id, rp);
        return rp;
    }

    _removeRemotePlayer(id) {
        const rp = this.remotePlayers.get(id);
        if (!rp) return;
        this.scene.remove(rp.mesh);
        this.remotePlayers.delete(id);
    }

    update(deltaTime, playerPos, playerYaw) {
        // 每 0.08 秒廣播一次自己的座標與視角（約 12Hz，順暢且不卡網路）
        if (this.peer) {
            this.syncTimer += deltaTime;
            if (this.syncTimer >= 0.08) {
                this.syncTimer = 0;
                this.send({
                    type: 'move',
                    x: Number(playerPos.x.toFixed(2)),
                    y: Number(playerPos.y.toFixed(2)),
                    z: Number(playerPos.z.toFixed(2)),
                    yaw: Number(playerYaw.toFixed(2))
                });
            }
        }

        // 平滑內插移動所有遠端玩家模型
        for (const rp of this.remotePlayers.values()) {
            rp.mesh.position.lerp(rp.targetPos, Math.min(deltaTime * 10, 1));
            rp.mesh.rotation.y = rp.targetYaw;
        }
    }
}
