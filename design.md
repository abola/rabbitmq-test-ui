# RabbitMQ Management UI — 設計文件

## 目錄

1. [功能需求](#1-功能需求)
2. [系統架構](#2-系統架構)
3. [前端設計](#3-前端設計)
4. [後端設計](#4-後端設計)
5. [資料流](#5-資料流)
6. [資訊安全](#6-資訊安全)
7. [維運設計](#7-維運設計)
8. [測試策略](#8-測試策略)
9. [實作順序](#9-實作順序)

---

## 1. 功能需求

基於 RabbitMQ Management API (port 15672) 實作以下功能：

| 功能 | 說明 | API 來源 |
|------|------|----------|
| 建立/刪除 Exchange | CRUD 操作 | Management API |
| 建立/刪除 Queue | CRUD 操作 | Management API |
| Binding 管理 | bind/unbind | Management API |
| 列出所有 Queue/Exchange/Binding | 清單查詢 | Management API |
| Queue 統計 | 訊息數、消費者數、速率 | Management API |
| Plugin 管理 | 列出、啟用、停用 | kubectl exec |
| 發送/消費訊息 | publish / get | AMQP (發送) + Management API (消費) |

---

## 2. 系統架構

### 2.1 架構總覽

```
┌─────────────────────────────────────────────────────────────┐
│  Windows Host                                                │
│                                                              │
│  ┌──────────┐    http://localhost:5173                       │
│  │ Browser  │◄──────────────────────────────────────┐       │
│  └──────────┘                                       │       │
│       │ http://localhost:3001/api/*                  │       │
│       ▼                                             │       │
│  ┌──────────────┐                                   │       │
│  │ Backend      │ ← Vite dev server (5173)          │       │
│  │ Fastify:3001 │    proxy /api/* → :3001    ───────┘       │
│  └──────┬───────┘                                           │
│         │                                                    │
│         │ http://172.30.123.179:31672/api/* (Management)     │
│         │ amqp://172.30.123.179:30672 (AMQP)                │
│         ▼                                                    │
│  ┌─ WSL Ubuntu 20.04 ──────────────────────────────┐       │
│  │  ┌─ K3s Cluster ────────────────────────────┐   │       │
│  │  │  Namespace: rabbitmq                      │   │       │
│  │  │  ┌──────────────────────────────────┐    │   │       │
│  │  │  │  RabbitMQ 3.9.29 Pod             │    │   │       │
│  │  │  │  :5672 (AMQP) → NodePort 30672   │    │   │       │
│  │  │  │  :15672 (Mgmt) → NodePort 31672  │    │   │       │
│  │  │  └──────────────────────────────────┘    │   │       │
│  │  └──────────────────────────────────────────┘   │       │
│  └──────────────────────────────────────────────────┘       │
└─────────────────────────────────────────────────────────────┘
```

### 2.2 為何需要 Backend 中間層

| 問題 | 說明 |
|------|------|
| CORS | RabbitMQ 預設不開放跨域 |
| 憑證暴露 | Basic Auth 不可暴露於前端 |
| AMQP 協議 | 瀏覽器無法直接建立 AMQP 連線 |
| Plugin 操作 | 需透過 kubectl exec |
| 快取 | 後端快取可減少對 RabbitMQ 的壓力 |

### 2.3 技術選型

| 層級 | 技術 | 理由 |
|------|------|------|
| 前端框架 | React 18 + TypeScript | 生態成熟、元件庫豐富 |
| 建構工具 | Vite | 啟動快、HMR 即時 |
| UI 元件庫 | Ant Design 5.x | 內建 Table/Form，適合管理後台 |
| 狀態管理 | TanStack Query (React Query) | 快取、輪詢、樂觀更新 |
| 後端框架 | Fastify + TypeScript | 高效能、內建日誌 (pino) |
| HTTP 客戶端 | undici (Pool) | 連線池、高效能 |
| AMQP 客戶端 | amqplib | Node.js 最穩定的 RabbitMQ 客戶端 |
| 驗證 | zod | 前後端共用 schema |
| 即時通訊 | WebSocket (@fastify/websocket) | 後端輪詢 + fan-out 推送 |

---

## 3. 前端設計

### 3.1 頁面結構

```
📊 總覽 (Dashboard)           /
📤 Exchanges                  /exchanges
📥 Queues                     /queues
🔗 Bindings                   /bindings
✉️  訊息 (Messages)            /messages
🔌 Plugins                    /plugins
⚙️  設定 (Settings)            /settings
```

| 路徑 | 頁面 | 說明 |
|------|------|------|
| `/` | Dashboard | 節點狀態、Queue/Exchange 數量、訊息速率 |
| `/exchanges` | ExchangeList | Exchange 清單 + 建立/刪除 |
| `/exchanges/:vhost/:name` | ExchangeDetail | 單一 Exchange 詳情、相關 Bindings |
| `/queues` | QueueList | Queue 清單 + 建立/刪除 |
| `/queues/:vhost/:name` | QueueDetail | 統計圖表、訊息瀏覽、Bindings |
| `/bindings` | BindingManager | Binding 總覽與管理 |
| `/messages` | MessageWorkbench | 發送/消費訊息工作台 |
| `/plugins` | PluginManager | Plugin 清單與啟停 |
| `/settings` | Settings | API 端點、認證設定 |

### 3.2 佈局

```
┌─────────────────────────────────────────────────┐
│  Header: Logo / 連線狀態燈號 / 叢集名稱           │
├────────┬────────────────────────────────────────┤
│  Side  │  Breadcrumb                            │
│  Nav   │────────────────────────────────────────│
│        │  Content Area                          │
│        │  (依路由切換)                           │
├────────┴────────────────────────────────────────┤
│  Footer: 版本資訊 / API 端點                      │
└─────────────────────────────────────────────────┘
```

### 3.3 各功能 UI 元件

**Exchange 管理**
- Table：name、type（Tag 顏色區分 direct/topic/fanout/headers）、vhost、durable、auto_delete
- 建立 Drawer：Name、Type Select、Durable Switch、Auto Delete Switch、Arguments key-value 表單
- 刪除：Popconfirm 確認

**Queue 管理**
- Table：name、state (Badge)、messages (ready/unacked/total)、consumers
- 上方彙總卡片：總 Queue 數 / 總訊息數 / 總消費者數
- QueueDetail 多 Tab：概覽 / 統計圖表 / 訊息瀏覽 / Bindings

**Binding 管理**
- 內嵌表單（非 Modal）：Source Exchange Select → Destination Type → Destination Select → Routing Key
- Table：source、destination、destination_type、routing_key
- Unbind：Popconfirm 確認

**訊息工作台**
- 發送面板：Exchange Select、Routing Key、Monaco Editor (payload)、Headers/Properties 展開
- 消費面板：Queue Select、數量、Ack Mode Radio、Get Messages 按鈕、結果 Card List

**Plugin 管理**
- Table：plugin name、version、enabled 狀態
- Switch 啟用/停用（觸發確認 Modal）
- 執行日誌顯示區塊

### 3.4 即時統計策略

| 頁面 | 輪詢間隔 | 方式 |
|------|----------|------|
| Dashboard | 5s | React Query polling |
| Queue 列表 | 5s | React Query polling |
| Queue 統計詳情 | 3s | WebSocket 推送 |
| Exchange/Binding | 10s | React Query polling |

前端以 Zustand 維護時序資料（環形緩衝區，60 點 = 5 分鐘），搭配 Recharts 渲染折線圖。

### 3.5 響應式設計

| 斷點 | 寬度 | 調整 |
|------|------|------|
| Desktop | >= 1200px | 完整側邊欄 |
| Tablet | 768-1199px | 側邊欄可收合，Table 減少欄位 |
| Mobile | < 768px | 側邊欄隱藏為 Drawer，Table 改 Card List |

### 3.6 前端目錄結構

```
frontend/src/
├── api/                    # API 層 (axios instance + 各資源 API)
├── hooks/                  # React Query hooks
├── stores/                 # Zustand (連線設定、時序統計)
├── pages/                  # 頁面元件
│   ├── Dashboard/
│   ├── Exchanges/
│   ├── Queues/
│   ├── Bindings/
│   ├── Messages/
│   ├── Plugins/
│   └── Settings/
├── components/             # 共用元件 (Layout, ArgumentsEditor, JsonEditor)
├── types/                  # TypeScript 型別
└── utils/                  # 工具函式 (formatters, constants)
```

---

## 4. 後端設計

### 4.1 API 端點

所有路由掛載於 `/api/v1`。

**Exchanges**

| 方法 | 路徑 | RabbitMQ API |
|------|------|-------------|
| GET | `/api/v1/exchanges` | `GET /api/exchanges` |
| GET | `/api/v1/exchanges/:vhost/:name` | `GET /api/exchanges/:vhost/:name` |
| PUT | `/api/v1/exchanges/:vhost/:name` | `PUT /api/exchanges/:vhost/:name` |
| DELETE | `/api/v1/exchanges/:vhost/:name` | `DELETE /api/exchanges/:vhost/:name` |

**Queues**

| 方法 | 路徑 | RabbitMQ API |
|------|------|-------------|
| GET | `/api/v1/queues` | `GET /api/queues` |
| GET | `/api/v1/queues/:vhost/:name` | `GET /api/queues/:vhost/:name` |
| PUT | `/api/v1/queues/:vhost/:name` | `PUT /api/queues/:vhost/:name` |
| DELETE | `/api/v1/queues/:vhost/:name` | `DELETE /api/queues/:vhost/:name` |
| DELETE | `/api/v1/queues/:vhost/:name/contents` | `DELETE /api/queues/:vhost/:name/contents` |

**Bindings**

| 方法 | 路徑 | RabbitMQ API |
|------|------|-------------|
| GET | `/api/v1/bindings` | `GET /api/bindings` |
| GET | `/api/v1/bindings/:vhost/e/:exchange/q/:queue` | `GET /api/bindings/:vhost/e/:exchange/q/:queue` |
| POST | `/api/v1/bindings/:vhost/e/:exchange/q/:queue` | `POST /api/bindings/:vhost/e/:exchange/q/:queue` |
| DELETE | `/api/v1/bindings/:vhost/e/:exchange/q/:queue/:props` | `DELETE /api/bindings/:vhost/e/:exchange/q/:queue/:props` |

**Messages**

| 方法 | 路徑 | RabbitMQ API |
|------|------|-------------|
| POST | `/api/v1/exchanges/:vhost/:name/publish` | AMQP channel.publish (confirm mode) |
| POST | `/api/v1/queues/:vhost/:name/get` | `POST /api/queues/:vhost/:name/get` |

**Overview & Stats**

| 方法 | 路徑 | RabbitMQ API |
|------|------|-------------|
| GET | `/api/v1/overview` | `GET /api/overview` |
| GET | `/api/v1/nodes` | `GET /api/nodes` |
| WS | `/api/v1/ws/stats` | 後端輪詢 + 推送 |

**Plugins**

| 方法 | 路徑 | 實作方式 |
|------|------|----------|
| GET | `/api/v1/plugins` | kubectl exec: `rabbitmq-plugins list` |
| POST | `/api/v1/plugins/:name/enable` | kubectl exec: `rabbitmq-plugins enable <name>` |
| POST | `/api/v1/plugins/:name/disable` | kubectl exec: `rabbitmq-plugins disable <name>` |

**Health**

| 方法 | 路徑 | 用途 |
|------|------|------|
| GET | `/api/v1/health/live` | 存活探針 |
| GET | `/api/v1/health/ready` | 就緒探針 (檢查 RabbitMQ 可連通) |

### 4.2 統一回應格式

```typescript
// 成功
{ success: true, data: T, meta?: { total?, timestamp } }

// 錯誤
{ success: false, error: { code: string, message: string, statusCode: number } }
```

**錯誤映射表**

| RabbitMQ 回應 | 我方轉換 | 錯誤碼 |
|--------------|---------|--------|
| 401 | 502 | `UPSTREAM_AUTH_FAILED` |
| 404 | 404 | `RESOURCE_NOT_FOUND` |
| 409 | 409 | `RESOURCE_CONFLICT` |
| ECONNREFUSED | 503 | `RABBITMQ_UNAVAILABLE` |
| Timeout | 504 | `RABBITMQ_TIMEOUT` |

### 4.3 Zod 驗證 Schema

```typescript
// Exchange
ExchangeCreateSchema = z.object({
  type: z.enum(["direct", "fanout", "topic", "headers"]),
  durable: z.boolean().default(true),
  auto_delete: z.boolean().default(false),
  internal: z.boolean().default(false),
  arguments: z.record(z.unknown()).default({}),
});

// Queue
QueueCreateSchema = z.object({
  durable: z.boolean().default(true),
  auto_delete: z.boolean().default(false),
  arguments: z.record(z.unknown()).default({}),
});

// Binding
BindingCreateSchema = z.object({
  routing_key: z.string().default(""),
  arguments: z.record(z.unknown()).default({}),
});

// Publish Message
PublishMessageSchema = z.object({
  routing_key: z.string(),
  payload: z.string(),
  payload_encoding: z.enum(["string", "base64"]).default("string"),
  properties: z.object({
    content_type: z.string().optional(),
    delivery_mode: z.number().min(1).max(2).optional(),
    headers: z.record(z.unknown()).optional(),
  }).default({}),
});

// Get Messages
GetMessagesSchema = z.object({
  count: z.number().min(1).max(1000).default(1),
  ackmode: z.enum(["ack_requeue_true", "ack_requeue_false",
                    "reject_requeue_true", "reject_requeue_false"])
           .default("ack_requeue_true"),
  encoding: z.enum(["auto", "base64"]).default("auto"),
});
```

### 4.4 vhost 編碼

預設 vhost `/` 在 URL 中必須編碼為 `%2F`，建立統一的 `encodeVhost()` 工具函式。

### 4.5 訊息發送：AMQP vs Management API

| 面向 | Management API `/publish` | AMQP (amqplib) |
|------|--------------------------|-----------------|
| 可靠性 | 不保證投遞 ("not reliable delivery") | 支援 confirm mode |
| 效能 | HTTP overhead | 持久連線、低延遲 |
| 適用 | 測試/除錯 | 正式訊息投遞 |

**決策：** 發送用 AMQP (confirm mode)，消費/預覽用 Management API `POST /get`。

### 4.6 WebSocket 即時統計

```
前端 <-- WebSocket --> 後端 StatsPoller <-- HTTP 輪詢 --> RabbitMQ API
```

- 後端以固定間隔 (5s) 輪詢 RabbitMQ API
- Fan-out 推送給所有已連線的 WebSocket client
- 無 client 時停止輪詢

### 4.7 後端目錄結構

```
backend/src/
├── server.ts                  # Fastify 入口
├── config.ts                  # 環境變數
├── routes/
│   ├── exchanges.ts
│   ├── queues.ts
│   ├── bindings.ts
│   ├── messages.ts
│   ├── overview.ts
│   └── plugins.ts
├── services/
│   ├── rabbitmq-client.ts     # Management API HTTP 代理核心
│   ├── amqp-service.ts        # AMQP 連線管理 (publish)
│   ├── kubectl-executor.ts    # kubectl exec 封裝
│   ├── cache-service.ts       # TTL 快取
│   └── stats-poller.ts        # WebSocket 統計輪詢
├── middleware/
│   ├── error-handler.ts
│   ├── rate-limiter.ts
│   ├── validator.ts           # zod schemas
│   └── auth.ts
├── schemas/
│   ├── exchange.ts
│   ├── queue.ts
│   ├── binding.ts
│   └── message.ts
└── types/
    └── index.ts
```

---

## 5. 資料流

### 5.1 Exchange CRUD

```
列表查詢:
  Browser → Frontend → GET /api/v1/exchanges
    → Backend → 檢查快取 → (miss) → GET /api/exchanges → RabbitMQ
    → 寫入快取 (TTL=15s) → 回傳 → Frontend 渲染 Table

建立:
  Browser → 填表 → POST → Backend → PUT /api/exchanges/%2F/{name} → RabbitMQ
    → 清除快取 → 回傳 201 → Frontend invalidateQueries → 重新抓取列表

刪除:
  Browser → 確認 → DELETE → Backend → DELETE /api/exchanges/%2F/{name} → RabbitMQ
    → 清除快取 → 回傳 204 → Frontend invalidateQueries
```

### 5.2 Queue 統計即時更新

```
進入 QueueDetail → Frontend 建立 WebSocket 連線
  → Backend StatsPoller 每 5s 輪詢 GET /api/queues/%2F/{name}
  → 推送統計資料 → Frontend 更新圖表
  → 離開頁面 → 關閉 WebSocket → 停止輪詢
```

### 5.3 訊息發送 (AMQP)

```
填寫 exchange/routingKey/payload → POST /api/v1/exchanges/:vhost/:name/publish
  → Backend → amqplib channel.publish (confirm mode)
  → 確認投遞 → 回傳 200 { routed: true }
```

### 5.4 訊息消費 (Management API)

```
選擇 Queue + count + ackMode → POST /api/v1/queues/:vhost/:name/get
  → Backend → POST /api/queues/%2F/{name}/get → RabbitMQ
  → 格式化 payload (JSON/文字/Base64) → 回傳 → Frontend 渲染 Card List
```

### 5.5 Plugin 管理 (kubectl exec)

```
GET /api/v1/plugins
  → Backend → kubectl exec -n rabbitmq <pod> -- rabbitmq-plugins list
  → 解析輸出 ([E*]=啟用, [  ]=停用) → 回傳列表

POST /api/v1/plugins/:name/enable
  → Backend → 白名單驗證 → kubectl exec ... rabbitmq-plugins enable <name>
  → 清除快取 → 回傳結果
```

### 5.6 快取策略

| 資源 | 前端 staleTime | 後端 TTL | 失效策略 |
|------|---------------|----------|---------|
| Exchange 列表 | 30s | 15s | CUD 操作後清除 |
| Queue 列表 | 15s | 10s | CUD 操作後清除 |
| Queue 統計 | 0s | 不快取 | WebSocket 推送 |
| Binding 列表 | 30s | 15s | CUD 操作後清除 |
| Plugin 列表 | 60s | 30s | 啟用/停用後清除 |
| Overview | 10s | 5s | 不主動清除 |

---

## 6. 資訊安全

### 6.1 認證架構

採用三層認證模型，RabbitMQ 憑證絕不暴露於前端：

```
[瀏覽器] ---(JWT/Session)--> [Backend] ---(Basic Auth)--> [RabbitMQ API]
```

- 使用者 → UI：HttpOnly + Secure + SameSite=Strict Cookie 承載 JWT
- Backend → RabbitMQ：Basic Auth，憑證僅存於環境變數或 K8s Secret
- 前端永遠無法取得 RabbitMQ 帳密

### 6.2 RBAC 角色設計

| 角色 | 權限 |
|------|------|
| Admin | 完整 CRUD、Plugin 管理 |
| Operator | Exchange/Queue/Binding CRUD、訊息收發 |
| Viewer | 唯讀（列表、統計） |

### 6.3 API 安全

**CSRF 防護**
- 所有 POST/PUT/DELETE 必須攜帶 CSRF Token
- Cookie 設定 `SameSite=Strict`

**XSS 防護**
- 所有 RabbitMQ API 回傳資料渲染前 HTML encode
- 訊息內容以 `<pre>` 純文字顯示，禁用 `dangerouslySetInnerHTML`
- CSP 標頭：`default-src 'self'; script-src 'self'`
- Security headers：X-Content-Type-Options: nosniff、X-Frame-Options: DENY

**Injection 防護**
- Exchange/Queue 名稱：URL encoding + 限制 `^[a-zA-Z0-9._-]+$`
- Routing Key：`^[a-zA-Z0-9._*#-]+$`

### 6.4 kubectl exec 安全 — 最高風險

**威脅：** 指令注入可導致 Pod 內任意命令執行。

**緩解措施：**

1. **嚴格白名單制** — 後端維護允許的 plugin 名稱清單，使用者只能從下拉選單選擇
2. **固定命令模板** — 使用者輸入只能是白名單中的值
3. **使用 `execFile` 而非 `exec`** — 避免 shell 解析

```typescript
// 危險 (禁止)
exec(`kubectl exec ${pod} -- rabbitmq-plugins enable ${userInput}`)

// 安全
const ALLOWED_PLUGINS = ['rabbitmq_management', 'rabbitmq_shovel', ...];
if (!ALLOWED_PLUGINS.includes(selectedPlugin)) throw new ForbiddenError();
execFile('kubectl', ['exec', pod, '--', 'rabbitmq-plugins', 'enable', selectedPlugin]);
```

4. **Pod SecurityContext**：`runAsNonRoot: true`、`allowPrivilegeEscalation: false`
5. **ServiceAccount 最小權限**：僅 `pods/exec` + `pods: get,list`，限制在 rabbitmq namespace

### 6.5 網路安全

| Port | 服務 | 暴露範圍 |
|------|------|---------|
| 443 (HTTPS) | Backend/UI | 外部 |
| 15672 | RabbitMQ Management API | 僅叢集內部 |
| 5672 | RabbitMQ AMQP | 僅叢集內部 |

```yaml
# NetworkPolicy: 僅允許 backend pod 存取 rabbitmq 15672
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: rabbitmq-allow-backend-only
spec:
  podSelector:
    matchLabels:
      app: rabbitmq
  ingress:
    - from:
        - podSelector:
            matchLabels:
              app: rabbitmq-ui-backend
      ports:
        - port: 15672
```

### 6.6 輸入驗證

| 欄位 | 規則 | 最大長度 |
|------|------|---------|
| Exchange 名稱 | `^[a-zA-Z0-9._-]+$` | 255 |
| Queue 名稱 | `^[a-zA-Z0-9._-]+$` | 255 |
| Routing Key | `^[a-zA-Z0-9._*#-]+$` | 255 |
| Vhost | `^[a-zA-Z0-9._/-]+$` | 255 |
| Exchange Type | 列舉：direct/fanout/topic/headers | N/A |
| Message Body | 任意 | 1MB |
| Plugin 名稱 | 嚴格白名單 | N/A |

前端驗證用於體驗，後端驗證用於安全 — 兩者都必須做。

### 6.7 稽核日誌

必須記錄：
- 登入成功/失敗（時間、IP、User-Agent）
- Exchange/Queue/Binding 建立/刪除（操作者、資源名稱、參數）
- kubectl exec 操作（完整命令、執行結果）
- 安全事件（CSRF 驗證失敗、未授權存取）

禁止記錄：密碼、Token、Authorization Header、訊息內容。

### 6.8 Secrets 管理

| Secret | 儲存方式 |
|--------|---------|
| RabbitMQ 帳密 | K8s Secret → 環境變數 |
| JWT 簽名金鑰 | K8s Secret (256-bit random) |
| TLS 憑證 | cert-manager |

`.gitignore` 必須包含 `*.env`、`*.pem`、`*.key`、`kubeconfig`。

### 6.9 安全實作優先順序

| 優先序 | 項目 |
|--------|------|
| P0 | kubectl exec 白名單防護 |
| P0 | 憑證不得暴露於前端 |
| P0 | RabbitMQ 15672 不對外暴露 |
| P1 | 後端認證 (JWT + bcrypt) |
| P1 | 輸入驗證 |
| P1 | HTTPS 強制 |
| P2 | CSRF Token、CSP、Security Headers |
| P2 | 稽核日誌 |
| P3 | RBAC、Rate Limiting、Vault |

---

## 7. 維運設計

### 7.1 部署策略

| 階段 | 方式 |
|------|------|
| Phase 1 (開發) | `npm run dev`，直連 RabbitMQ NodePort |
| Phase 2 | Dockerfile + docker-compose |
| Phase 3 | K8s Deployment，與 RabbitMQ 同 namespace |

生產環境部署於 K8s 內，透過 Service DNS 直連 RabbitMQ（`rabbitmq.rabbitmq.svc.cluster.local:15672`）。

### 7.2 組態管理

```
優先順序（高→低）：
1. K8s Secret     → RabbitMQ 帳密、JWT secret
2. K8s ConfigMap  → API URL、log level
3. .env.local     → 本地開發覆寫
4. .env           → 預設值
```

| 變數 | 用途 | 來源 |
|------|------|------|
| `RABBITMQ_API_URL` | Management API 端點 | ConfigMap |
| `RABBITMQ_USERNAME` | 認證帳號 | Secret |
| `RABBITMQ_PASSWORD` | 認證密碼 | Secret |
| `K8S_NAMESPACE` | kubectl exec 目標 namespace | ConfigMap |
| `K8S_POD_LABEL` | 定位 RabbitMQ Pod | ConfigMap |
| `LOG_LEVEL` | 日誌等級 | ConfigMap |

### 7.3 健康檢查

| 端點 | K8s 探針 | 檢查內容 |
|------|---------|---------|
| `/api/v1/health/live` | livenessProbe | 程序存活 |
| `/api/v1/health/ready` | readinessProbe | RabbitMQ API 可連通 |

### 7.4 日誌策略

使用 pino（Fastify 內建），輸出 JSON 至 stdout/stderr，由 K8s log agent 收集。

| 等級 | 場景 |
|------|------|
| error | RabbitMQ 連線失敗、kubectl exec 失敗 |
| warn | API 回應緩慢 (>2s)、重試中 |
| info | CRUD 操作成功、Plugin 啟用/停用 |
| debug | 請求/回應詳細內容（僅開發啟用） |

### 7.5 連線失敗處理

**重試策略：** 最多 3 次，指數退避 1s → 2s → 4s，僅對暫時性錯誤重試。

**斷路器：** 連續 5 次失敗 → 開啟，30 秒後半開試探。

**前端狀態列：** 綠色（正常）/ 黃色（重連中）/ 紅色（斷線）。

### 7.6 備份/還原

- **匯出定義**：UI 內建按鈕呼叫 `GET /api/definitions` 下載 JSON
- **匯入定義**：`POST /api/definitions` 上傳還原（標記為危險操作，需二次確認）
- **排程備份**：建議 K8s CronJob 每日匯出至 PVC/S3

### 7.7 資源限制

```yaml
resources:
  requests: { cpu: 100m, memory: 128Mi }
  limits:   { cpu: 500m, memory: 256Mi }
```

管理工具同時使用者極少（1-5 人），1 副本即可，搭配 K8s 自動重啟。

### 7.8 RBAC (K8s)

```yaml
apiVersion: rbac.authorization.k8s.io/v1
kind: Role
metadata:
  namespace: rabbitmq
  name: rabbitmq-ui-role
rules:
- apiGroups: [""]
  resources: ["pods"]
  verbs: ["get", "list"]
- apiGroups: [""]
  resources: ["pods/exec"]
  verbs: ["create"]
```

### 7.9 CI/CD

```
Push/PR → Lint + Type Check → Unit Test → Integration Test → Build Docker Image
        → Trivy 安全掃描 → Push to Registry → Deploy (staging: 自動, prod: 手動審核)
```

---

## 8. 測試策略

### 8.1 測試金字塔

```
        /  E2E  \          ~10%  Playwright
       /----------\
      / Integration \       ~30%  Supertest + nock/Testcontainers
     /----------------\
    /    Unit Tests     \   ~60%  Vitest + React Testing Library
   /____________________\
```

### 8.2 各功能關鍵測試案例

**Exchange CRUD**
- Unit: 名稱驗證（空值、特殊字元、超長）、type 選項渲染
- Integration: PUT/DELETE 正確轉發、刪除有 Binding 的 Exchange
- E2E: 建立 topic exchange → 列表確認 → 刪除

**Queue CRUD**
- Unit: 名稱驗證、arguments 表單處理
- Integration: PUT/DELETE/GET 正確轉發
- E2E: 建立 Queue → 列表確認 → 刪除

**Binding**
- Unit: routing key 驗證、Exchange/Queue 下拉過濾
- Integration: POST/DELETE 正確轉發（含 properties_key）
- E2E: 建立 binding → 列表驗證 source/destination/routing_key

**Queue 統計**
- Unit: 數字格式化、null/0 值顯示
- Integration: GET 回傳 messages/consumers 正確解析
- E2E: 發送訊息後 message count 即時反映

**Plugin 管理**
- Unit: 命令組裝、`rabbitmq-plugins list` 輸出解析、**名稱注入防護 (P0)**
- Integration: enable/disable 成功解析、kubectl 逾時處理
- E2E: 啟用 plugin → 列表狀態更新

**訊息**
- Unit: payload 編碼、headers 驗證
- Integration: publish (AMQP confirm)、get (ackmode 參數)、空 Queue 回傳
- E2E: 發送 JSON → 消費 → 內容一致

### 8.3 安全測試

| 情境 | 驗證重點 |
|------|---------|
| Plugin 名稱 `; rm -rf /` | 被白名單拒絕 |
| Plugin 名稱 `$(whoami)` | 被白名單拒絕 |
| Queue 名稱 `<script>alert(1)</script>` | 前端正確 escape |
| vhost `../../etc/passwd` | 後端正確 encode URL |

### 8.4 Mock 策略

- **後端測試**：nock 攔截 RabbitMQ HTTP、Mock child_process (kubectl)
- **前端測試**：msw 攔截 Backend API
- **整合測試**：Testcontainers 啟動真實 RabbitMQ（少量冒煙測試）

### 8.5 CI 門檻

- 行覆蓋率 >= 80%，分支覆蓋率 >= 70%
- PR 必須通過 lint + unit + integration
- E2E 於合併 main 時執行

### 8.6 測試目錄結構

```
tests/
├── unit/
│   ├── frontend/components/
│   └── backend/handlers/ + plugin/
├── integration/
│   ├── setup.ts (Testcontainers)
│   └── *-api.test.ts
├── e2e/
│   └── *-flow.spec.ts (Playwright)
├── fixtures/
│   ├── exchanges-list.json, queues-list.json, ...
│   ├── error-responses/
│   └── edge-cases/
├── mocks/
│   ├── msw-handlers.ts
│   └── kubectl-executor.mock.ts
└── performance/
    └── k6/ (exchange-crud.js, message-throughput.js)
```

---

## 9. 實作順序

| 階段 | 內容 | 範圍 |
|------|------|------|
| **Phase 1** | 專案骨架 | Fastify server + config + RabbitMQ HTTP client + 健康檢查 + Vite + React Router + Layout |
| **Phase 2** | Exchange CRUD | 前後端完整資料流範例 |
| **Phase 3** | Queue CRUD + 統計 | Queue 列表/建立/刪除 + WebSocket 即時統計 |
| **Phase 4** | Binding CRUD | Exchange-to-Queue / Exchange-to-Exchange |
| **Phase 5** | 訊息操作 | AMQP 發送 + Management API 消費/預覽 |
| **Phase 6** | Plugin 管理 | kubectl exec + 安全白名單 |
| **Phase 7** | 安全強化 | JWT 認證、CSRF、CSP、Rate Limiting、稽核日誌 |
| **Phase 8** | 測試 + CI/CD | 單元/整合/E2E 測試 + GitHub Actions |
| **Phase 9** | K8s 部署 | Dockerfile + K8s manifests + RBAC + NetworkPolicy |
