# Thomas Express UI/UX improvement plan

**整理日期：**2026-10-30（香港時間）；檢查及討論跨 10 月 29–30 日進行。

**發佈補註：**用戶其後明確授權將當時嘅 App、規劃及文件清理一併推送 GitHub 並整合 main。以下「本次／本機」描述原規劃階段。未來 push 仍須另外取得明確指示。

**本機分支狀態：**Customer 寄件、總覽及收件詳情已按本文件實作於 `feature/phase1-customer-workflows`。實際驗證結果及餘下工作見 [progress.md](../progress.md) 同 [MEMORY.md](../MEMORY.md)。以下保留原規劃同量度，供對照。

**工作方式：**只在本機規劃及檢查；除非用戶明確要求 push，否則不 git push、不開或更新 remote PR。本次沒有改動 application source、Backend 或資料庫 schema。

**每位人類及 AI 貢獻者：**開始前閱讀 [MEMORY.md](../MEMORY.md) 及 [progress.md](../progress.md)；任何 UI/UX、程式、測試或文件改動後，都須更新兩份紀錄。進度／報告證據以這兩份為準，依照 [AGENTS.md](../AGENTS.md) 及 [CONTRIBUTING.md](../CONTRIBUTING.md)；本文件只承載 UI/UX 專項規格。

## 1. 工具與設計原則

兩個 skills 已用 Codex skill-installer 安裝到個人目錄；沒有覆蓋現有 skills 或 repo AGENTS.md。

| Skill | 來源及固定版本 | 本次用途 |
| --- | --- | --- |
| `impeccable` | [pbakaus/impeccable](https://github.com/pbakaus/impeccable/tree/66c5ac65e3b9ced93ce1e7a781528f6cc1b11d90/.agents/skills/impeccable)，skill 4.8.0；engine 0.1.18 | 以 Operate 任務介面原則，檢查現有流程、資訊層次、可讀性與 responsive 行為 |
| `landing-page-design` | [elayadesign/ai-design-skills](https://github.com/elayadesign/ai-design-skills/tree/ded7efc9d5c02761c41a03caf3b78f9259ab8828/skills/landing-page-design) | 參考字級、間距、清楚 CTA、完整 loading／empty／error states |

安裝位置為 `C:/Users/hokai/.codex/skills/impeccable` 及 `C:/Users/hokai/.codex/skills/landing-page-design`。Skills 可於下一個 turn 自動載入；今次已直接閱讀並應用其規劃指引。

Thomas Express 是工作型 App。以用戶確認的「保留現有品牌」為優先，保留系統字型與 CJK fallback、Lucide 圖示、標誌及橙／鼠尾草綠 identity；不為套用 landing-page 模板而替換品牌、加入 tagline 動畫、見證、價錢或宣傳段落。這一輪不新增字型／圖示套件、外部資產或 runtime API。

## 2. 已檢查的現況

以現有 commit `5158326` 的本機 App 為基準。使用 headless Chromium 檢視 English／zh-HK，在 1440×844、390×844、320×844 量度 Customer overview 及寄件表單，並實際操作離開／返回表單。這是桌面及模擬手機 viewport 檢查，不代表實體手機、完整 screen-reader 或所有頁面的 WCAG 審核。

| 發現 | 實際證據 | 改善優先次序 |
| --- | --- | --- |
| 包裹操作太低 | 390px：包裹區由 y=1326（zh-HK）／1372（English）開始；第一個包裹由 y=1527／1573 開始。1440px 下第一個包裹亦在 y=974 | P1：重排 Customer 首屏 |
| 小字影響閱讀 | 手機 overview kicker 8px、運單編號 10px、說明 11px、列表 footer 8px | P1：統一功能文字字級及對比 |
| 表單返回會失去輸入 | 三種寬度、兩種語言均重現：改 Sender name → 返回列表 → 再開寄件，輸入消失 | P1：保留同一登入期間的寄件草稿 |
| 登入頁有對比與小字提示 | Source detector 回傳 `[]`；rendered login 掃描回傳 14 個提示，包括 4 個 functional small-text、5 個 low-contrast candidates。可重核例子：`#66745e` 在 `#e9eddf` 約 4.2:1 | P1：先驗證並修正實際文字配色；不把所有 detector 提示視為已確認缺陷 |
| 部分觸控操作偏細 | 390px：登出 36×36、search input 高 42px；目前測過的 overview／form 沒有水平 overflow | P2：統一觸控尺寸；維持既有 responsive 優點 |

本機證據在 Git 忽略的 `.data/ui-ux-baseline/`，包括 metrics.json 及雙語截圖；掃描輸出在 `.data/ui-ux-source-audit.json`、`.data/ui-ux-login-audit.json`。Impeccable context 與 detector 已實際執行；沒有執行宣稱「兩個獨立評審」的 critique workflow，亦沒有使用 subagents。

## 3. 第一輪實作規格（Customer 優先）

### A. 可讀性與共用樣式

- 在現有 stylesheet 建立可重用 type／spacing／semantic-color tokens，逐步替換本輪觸及元件的散落值。Body 16/24px、一般列表／label 14/20px、metadata 最低 12/16px；主要按鈕 16/24px、次要按鈕 14/20px；標題採 24/32、30/36、36/40px。移除無必要的小型 kicker，不單靠把裝飾放大填滿畫面。
- 間距採 4、8、12、16、24、32、40、48px；保留現有品牌形狀，規範 control 8px、panel 16px radius。以既有 `#c94b25` accent、`#e9eddf` sage、`#f6f6f2` ground、white surface 為基準；正文使用 `#29372f`，secondary 候選 `#56624d`。所有實際文字／背景配對須重算對比才驗收。
- Body／helper／status 等一般文字達 4.5:1，大字達 3:1；主要操作與 icon button 的產品目標為至少 44×44 CSS px。44px 是本項目的易用性目標；WCAG 2.2 AA 的 target-size minimum 是 24×24px，並有 spacing 等例外，不能把所有低於 44px 的元素直接報為違規。
- English／zh-HK 使用同一套版面規則，中文正文 line-height 至少 1.5；保留語言設定、document lang、香港時間及完整用戶資料原文。減少只有顏色的狀態差異，保留狀態文字與明確 focus ring。

### B. Customer overview：先見到包裹

- 順序改為：標題＋建立寄件單 → 緊湊摘要 → All／Sent／Received tabs＋搜尋／更新 → 包裹列表。大型宣傳 panel 不再佔首屏；route map 以包裹詳情為主要入口，overview 可放在列表之後的可展開預覽。
- 摘要使用三個緊湊項目：寄出中、接收中、待我領取。前兩者分別是自己作為 Sender／Receiver 且尚未完成的包裹；待我領取只計自己作為 Receiver 且 `ready_for_pickup`，避免把他人的領取任務當成自己的。
- 保留 All／Sent／Received、搜尋字串及返回列表位置。更新操作保留 filter，成功 fetch 後顯示真實「上次更新」時間；失敗時保留舊資料並提供重試，不能標成即時追蹤。
- 分開「尚未有包裹」與「搜尋沒有結果」：前者提供建立寄件單，後者提供清除搜尋／篩選。包裹列優先顯示描述、運單編號、狀態及交收方式；完整地址留在詳情。

### C. 寄件表單：少失誤、可返回

- 維持一頁三組資料，保留現有預設姓名、自提／上門分支及 Receiver account 關聯。顯示必填標記、電話格式、公斤單位與上限；不新增公開註冊、地址服務或聯絡人電話 API。
- 將草稿提升至登入中的 workspace，以 account ID 區分；同一 session 內切換頁面、語言及返回時保留。送出成功或登出時清除。此輪不把姓名、電話或地址寫入 localStorage；重新整理仍不是持久草稿，dirty form 在 refresh／離開頁面時使用瀏覽器 leave guard。
- 欄位及表單層驗證錯誤均使用雙語；錯誤出現後 focus 第一個有問題欄位，並正確連結 error text。提交中防重複提交；失敗保留全部輸入；成功導向詳情並顯示已建立訊息及 tracking number。
- 手機主要按鈕維持至少 44px，input 文字 16px；底部 action bar 需有足夠內容 padding，不能遮住最後一個欄位或錯誤訊息。

### D. 收件詳情：先交收，再看地圖

- 目前狀態、tracking number、交收方式及下一步先顯示。對應 Receiver 的可用收件碼區放在 map／附加資料之前；Sender 或無關帳戶不可因新 layout 取得收件碼。
- 可交收時保留明確的「顯示收件碼」操作，清楚顯示有效期／香港時間及失效／鎖定後聯絡營運人員補發的指引；已交收後停止顯示可用 code。新增 copy 功能只用於 tracking number，提供可讀取的成功／失敗回饋。
- 時間線保持 timestamp、actor 及狀態語意。Map 保留 SVG、起終點與「示意路線，並非即時 GPS」；手機地區名稱改用正常 HTML labels，避免 viewBox 縮放後的微型 SVG 文字。
- Loading、empty、error、success 與權限狀態採一致版型；使用貼近內容的 loading placeholder，並保留 reduced-motion 與 screen-reader 提示。

Staff 只做共用字級／對比／語言／focus 的必要同步；獨立 Staff dashboard 重排、營運 detail 的 active navigation／breadcrumb 修正留待第二輪。仍然是一個 App、兩種用途，不拆成兩個 application。

## 4. 驗收與交付順序

| 順序 | 可 review 的交付 | 驗收重點 |
| --- | --- | --- |
| 1 | Type／color／spacing tokens 與共用 controls | 實際配色達指定對比；功能文字至少 12px，input 16px；鍵盤及主要 touch target 合格 |
| 2 | Customer overview 重排 | 390×844、兩種語言、4 個 fixtures 時 tabs、search 及首個包裹可見於首屏；320px 不水平捲動；摘要數字沒有跨帳戶誤算 |
| 3 | Form draft／validation | 離開再返回、切換語言保留草稿；登出不洩漏上一帳戶草稿；失敗保留輸入；成功只建立一張訂單 |
| 4 | Receiver detail／map／states | 可用 code 的 reveal 操作位於手機首屏；可供領取、錯碼、過期、鎖定、已使用、無權限均清楚；仍由 Backend 驗證交收 |
| 5 | Regression 與本機 review | 跑既有 33 個 unit/API cases、11 個 browser cases，再加入本輪必要測試；build／format；重跑 source／rendered detector及人工確認，不把掃描零提示等同完整 WCAG 認證 |

新增情境需涵蓋 0／1／12 個包裹、0 筆搜尋結果、180 字長描述／地址、兩種語言、320／390／768／1440px、200% 文字放大、鍵盤操作、API 失敗與 reduced motion。所有測試都使用 synthetic data；現有 API、狀態機、一次性 code 與 Customer／operator 邊界維持。

預計改動集中於現有 `src/` React components、stylesheet、翻譯字典及相關測試；沒有 public API／schema migration。上述新增驗收尚未執行，今次只有 baseline 量度與規劃。完成每組本機驗證後交用戶 review；提交與發佈節奏另按用戶明確指示處理，尤其不自行 push 或開 PR。

## 5. 選定方向與保留事項

- 用戶已確認品牌保留及 Customer 優先；這份計劃是下一輪可實作的建議，未代表已授權實作或全組批准。
- 現有個人 skills 安裝屬開發環境，不加入 application dependencies、Actions、paid service 或自動 hook。
- 本次只產生本機計劃／context 文件及 Git 忽略的檢查證據；沒有執行 UI 修正、沒有新增 commit、沒有 push 或 remote PR 變更。

參考：[Impeccable](https://github.com/pbakaus/impeccable)、[AI Design Skills](https://github.com/elayadesign/ai-design-skills)、[W3C Contrast Minimum](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)、[W3C Target Size Minimum](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html)。
