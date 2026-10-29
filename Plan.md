# Thomas Express — Phase 1 Plan

**日期：**2026-10-29（香港時間）

**狀態：**按本次對話整理的第一階段計劃；用戶已認同以下方向，仍需全組確認。

**實際進度：**用戶其後授權執行本計劃，並要求加入 zh-HK 切換。React／Express／MongoDB prototype 及語言設定已實作；33 個 unit／API／持久化／啟動測試及 11 個瀏覽器測試已通過。獨立 PR review、全組確認及第二位組員重現仍未完成。詳見 [測試紀錄](docs/testing.md)。

**Goal：**建立一個本地包裹配送 prototype，讓 Sender 建立寄件單、Receiver 追蹤及驗證收件，並讓工作人員記錄配送進度。

**Architecture：**系統分為 React User App，以及 Backend API／MongoDB。另提供簡單營運頁面更新配送及交收紀錄；第一階段先做基本登入，不建立完整 Staff／Courier 角色權限系統。

**Tech direction：**React 19、Vite 8、Node.js 24、Express 5、MongoDB；實際版本以 package-lock.json 及 [技術設計](docs/implementation.md) 為準。

> 本文件記錄本次對話的最新方向，並不代表全組已批准，亦不是已完成的功能清單。後續實作按小 task branch／PR 推進，由同一執行者逐項處理，不使用 subagents。

## 1. 已在本次對話確認的方向

| 項目 | Phase 1 方向 |
| --- | --- |
| 產品 | Thomas Express；參考 SF Express 流程的獨立教學 prototype，並非官方產品或整合 |
| 業務 | 香港本地 Sender → Receiver 包裹配送；由配送服務處理運送 |
| Frontend | 使用 React；按 responsive web app 理解，手機及電腦瀏覽器均可使用 |
| 語言 | English／繁體中文（香港）可切換；登入頁及登入後均可選擇，記住瀏覽器選擇，保留表單資料 |
| Database | MongoDB；先以本地開發及模擬資料為原則 |
| 登入 | 帳號／密碼登入、登出、保持登入狀態；完整角色權限管理延後 |
| 交收 | 同時支援上門交收及自提點取件 |
| 地圖 | 起點、目的地／自提點、示意路線及最新狀態；不代表實際 GPS 或道路路線 |
| 收件確認 | 使用收件碼／取件碼驗證交收，成功後不可重複使用 |

React 負責 user interface；Backend 負責資料驗證、登入狀態、配送規則及 MongoDB 存取。瀏覽器不直接連接 MongoDB。

參考：[React 官方網站](https://react.dev/)。如日後改為 Android／iOS 原生 App，需要另行評估 React Native；本階段不包含原生安裝包。

## 2. 功能與畫面

### A. User App

- **登入：**登入頁、登出及保持登入狀態；建議先使用預設測試帳戶，註冊及忘記密碼不列入核心流程。
- **建立寄件單：**寄件人及收件人姓名、電話、寄件地址、交收方式、收件地址或所選自提點、包裹描述及重量；建立唯一 tracking number。
- **我的包裹：**同一 Customer 可同時是 Sender 或 Receiver，分為「我寄出」及「我接收」。
- **包裹詳情：**顯示寄件資料、交收方式、目前狀態、時間線及清楚標示的模擬路線；自提訂單顯示自提點資料。
- **收件碼：**供對應 Receiver 查看，再由交收人員輸入驗證；tracking number 不作為領件憑證。

### B. Backend 與簡單營運頁面

Customer 與 Staff／operator 使用同一個 React App、API 及 MongoDB；根據登入帳戶顯示營運入口，Backend 另外檢查 operator 身份。現階段並非兩個獨立 application。

- 提供登入、登出、登入狀態查詢、寄件單建立／查詢及自提點列表等 API 能力。
- 記錄收件、配送安排及配送進度，讓工作人員可操作更新；Staff／Courier 是業務角色描述，第一階段不建完整分角色介面或權限設定功能。
- 提供上門交收及自提取件的收件碼驗證能力，驗證成功才完成訂單。
- 儲存每次配送事件的狀態、時間及操作人；後端限制合法狀態轉換。
- 登入後保留基本資料隔離：Customer 只可讀取自己寄出或接收的訂單。營運 API 由單一 operator flag 保護，不能只靠隱藏前端按鈕。

## 3. 配送流程與資料

以下狀態已按用戶授權實作；仍不代表全組已確認。完整機器狀態名稱及規則見 [技術設計](docs/implementation.md)。

**共同起點：**

建立寄件單 → 待收件 → 已收件

**上門交收：**

已收件 → 派送中 → 收件碼驗證成功 → 已送達

**自提取件：**

已收件 → 運往自提點 → 待領取 → 取件碼驗證成功 → 已領取

「驗證成功」是完成交收的操作，不是另一個持久配送狀態。收件碼錯誤時不得完成訂單；同一包裹重複提交或同時提交交收請求，只可成功完成一次。

建議的資料分組：

| 資料 | 主要內容 |
| --- | --- |
| Users | 帳戶識別、登入資料及顯示名稱；密碼以雜湊儲存 |
| Shipments | Tracking number、Sender／Receiver 帳戶關聯、聯絡及地址資料、包裹資料、交收方式、目前狀態及建立時間 |
| Shipment events | 所屬包裹、狀態變更、事件時間、操作人及必要備註；嵌入 shipment，與狀態更新一併原子寫入 |
| Pickup points | 模擬自提點名稱、地址及地圖位置 |
| Receipt verification | 所屬包裹的驗證資料及使用狀態；不在一般訂單查詢或操作紀錄中暴露收件碼 |

先使用少量固定模擬地址、自提點及測試帳戶。Receiver 與帳戶的關聯須明確建立，不單靠輸入電話號碼就取得他人的包裹。

## 4. 技術決定與待確認項目

執行本計劃時，以下技術預設已落實；完整內容及原因記錄於 [技術設計](docs/implementation.md)。全組確認仍然獨立處理。

1. **技術及啟動方式：**React＋Vite、Node.js＋Express、官方 MongoDB driver；本地 MongoDB binary 使用 WiredTiger 持久儲存。Node test runner／Supertest 及 Playwright 驗證。README 已提供實際安裝／啟動／測試指令。
2. **登入與資料邊界：**預設 synthetic 帳戶、八小時 opaque cookie session、明確 Sender／Receiver account ID 關聯；單一 operator flag 保護營運 API，完整 RBAC 延後。
3. **欄位及配送規則：**八位數模擬電話、必填文字欄位、重量大於 0 且最多 30 kg。先指派 demo courier 再收件；兩種配送分支不可跳步或倒退，最終狀態須經收件碼驗證。
4. **收件碼與地圖：**進入可交收狀態時產生六位碼，有效期 24 小時，錯五次鎖定；operator 可在可交收狀態補發並令舊碼失效。Receiver 專用 API 顯示碼；地圖使用本地 SVG 及模擬地區位置，沒有外部 API。
5. **組內確認（待處理）：**確認 Phase 1 功能、負責人及 reviewer，保留真實確認紀錄。README、scope 及測試文件已反映用戶授權的實作狀態，並明確保留全組尚未確認的標記。

## 5. 建議實作順序

以下按實際技術工作更新；人類確認及 review 不會以自動測試代替。

- [x] **Milestone 1 — 設計與環境：**技術預設、本地環境、模擬資料及啟動說明已建立；全組確認另列待辦。
- [x] **Milestone 2 — 登入：**登入、登出、保持登入狀態及基本資料隔離已實作並驗證。
- [x] **Milestone 3 — 寄件與查詢：**兩種交收方式、tracking number、寄出／接收、詳情及持久儲存已實作並驗證。
- [x] **Milestone 4 — 配送與交收：**營運頁面、合法轉換、事件紀錄、收件碼及並行交收限制已實作並驗證。
- [ ] **Milestone 5 — 地圖與整合：**地圖、完整 demo、測試及文件已完成；[Draft PR #7](https://github.com/use1essx/Thomas-express/pull/7) 已建立，獨立 review 尚待組員處理。

每個 milestone 可拆成小 task branch；更改 business rule 時加入對應測試，避免一次加入整套未驗證功能。

## 6. 驗收情境（預期結果）

| 情境 | 預期結果 |
| --- | --- |
| 正確／錯誤密碼、重新整理、登出 | 正確登入並保持狀態；錯誤密碼不建立 session；登出後不能繼續使用受登入保護的功能 |
| Sender／Receiver 與無關帳戶讀取訂單 | 對應雙方在各自列表及詳情頁看到訂單；無關帳戶直接呼叫 API 亦不能取得資料或收件碼 |
| 建立上門及自提訂單；提交無效欄位 | 有效資料產生唯一 tracking number；自提須選有效自提點；無效資料不建立訂單 |
| 完成兩種配送流程；嘗試跳步或倒退 | 合法更新產生狀態、時間及操作人紀錄；無效更新不改變現有資料 |
| 正確／錯誤／已使用的收件碼；重複交收請求 | 只在正確交收階段接受有效碼；錯碼不完成訂單；同一訂單只完成一次 |
| 手機及電腦查看位置、詳情及時間線 | 兩種交收方式的目的地正確；示意路線清楚標示；基本操作可用 |
| 重新啟動 application／以乾淨 checkout 啟動 | 訂單資料可重新讀取；按文件能建立環境及載入 synthetic seed data |

上表是預期結果；實際執行紀錄及仍未執行的第二位組員重現見 [docs/testing.md](docs/testing.md)。GitHub Actions 維持停用，不宣稱 CI 通過。

## 7. 暫不納入核心 Phase 1

- 完整 Staff／Courier 角色權限管理、權限管理介面及原生手機 App。
- 即時 GPS、實際道路規劃、自動最佳路線及外部 SF Express 整合。
- 真實付款、SMS／email 發送、付費服務及雲端部署。
- 配送失敗重試、取消、退件及自提逾期處理：保留為後續評估項目；不是本階段承諾。
- 自提櫃硬件、多倉分流、庫存管理及跨境清關。

開發及示範一律使用 synthetic data；不提交真實客戶資料、credentials、.env 或本地 runtime database。

## 與現有文件的關係

[README.md](README.md)、[CONTRIBUTING.md](CONTRIBUTING.md) 及 [docs/scope.md](docs/scope.md) 已閱讀。最初文件只規劃上門配送及角色權限；用戶其後確認「上門＋自提、React、MongoDB、登入優先」並授權執行。本次同步 README／scope／測試文件，明確保留全組確認及獨立 review 未完成的狀態。

最初只建立 Plan.md；其後用戶要求執行完整計劃，現已加入 application 及實際測試紀錄。未部署外部服務、未啟用 Actions、未代替任何組員提交個人 logbook 或課業聲明。
