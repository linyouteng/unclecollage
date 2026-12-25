# unclecollage

## 分享網址格式

新增案件若未手動輸入網址代碼，系統會依服務日期自動產生流水號，例如 `20260528-001`、`20260528-002`。公開分享網址格式為 `https://photos.naturaluncle.com/20260528-001`；舊版 `/p/<slug>` 連結仍保留支援。


## PWA / 加入主畫面

本版本已加入 `manifest.webmanifest`、`service-worker.js`、`assets/pwa.js` 與 PWA 圖示。部署到 Netlify HTTPS 網址後，手機可透過瀏覽器「加入主畫面」或「安裝應用程式」方式，以接近 APP 的形式開啟。

- iPhone / iPad：建議使用 Safari，點分享按鈕，再選「加入主畫面」。
- Android / 桌機 Chrome、Edge：可點瀏覽器的「安裝」提示，或右上角選單中的「安裝應用程式 / 加入主畫面」。


## Logo assets

頁面已改用依顯示尺寸輸出的品牌圖檔：

- `assets/brand/logo-mark-32.webp`：案例清單導覽列
- `assets/brand/logo-mark-64.webp`、`logo-mark-128.webp`：管理頁與高解析螢幕
- `assets/brand/logo-wordmark-h64.webp`、`logo-wordmark-h128.webp`：橫式品牌 Logo
- `assets/brand/logo-social-1200x630.jpg`：社群分享預設圖片

`logo.png` 與 `logo2.png` 僅保留縮小後的相容版本，避免舊連結直接引用時失效。PWA 圖示維持既有尺寸並重新進行無損 PNG 壓縮。

## 客戶社群分享功能（2026-10-22）

客戶分享頁 `post.html` 已新增位於完整照片與說明之後的社群分享區塊；原本頁面上方的「連結分享」按鈕已移至底部分享流程，避免客戶尚未看完成果就先看到分享邀請。照片瀏覽、下載 ZIP 與原有服務連結保留。

- 預設分享文案以客戶分享清洗紀錄的角度撰寫，可自行修改。
- LINE：開啟 LINE 分享畫面並帶入文字及案件網址。
- Facebook：開啟網址分享畫面，並嘗試先複製文案，供客戶自行貼上；Facebook 不允許網站預先填入貼文文字。
- Threads：開啟發文意圖頁並預填文字及案件網址。
- Instagram：提供複製文案、複製案件網址及開啟 Instagram 的步驟，提醒客戶在限時動態使用「連結」貼紙。
- 所有平台均由客戶自行確認及發布，不會自動發文。
- Service Worker 快取版本升級至 `v1.0.7`，讓已安裝的 PWA 能更新新的分享頁面。


## GA4 追蹤（2026-10-23）

公開的 `gallery.html` 與 `post.html` 已加入 GA4，使用評估 ID `G-Y1M01156XR`。管理員已登入時會略過案例清單的追蹤，避免管理操作大量混入公開網站數據。

追蹤事件包括：

- `page_view`：案例清單或清洗紀錄頁瀏覽（詳情頁統一使用虛擬路徑 `/case.html`）。
- `case_open`：從案例縮圖或標題開啟案例。
- `case_list_filter`、`case_search`、`case_category_filter`、`case_list_pagination`：案例清單篩選、搜尋、分類與翻頁。
- `case_photo_view`：開啟或切換放大照片。
- `case_zip_download`：點擊下載 ZIP。
- `customer_share_click`：點選 LINE、Facebook、Threads 或 Instagram 分享方式。
- `customer_share_copy`：複製分享網址或文字。
- `cta_click`、`booking_click`、`line_click`、`pricing_click`、`official_site_click`：點擊服務行動按鈕。

隱私保護：GA4 使用固定虛擬頁面路徑及通用頁面標題；不傳送案件代碼、案件標題、案件說明、照片網址、顧客輸入的分享文字或搜尋字詞。事件只使用固定類別、入口位置、照片序號及結果數量等必要參數。分享事件只表示使用者點擊分享／複製操作，不代表已成功發布。

注意：此版本只為照片案例清單與分享頁加入追蹤；正式預約成功仍須在預約系統中另行驗收，`booking_click` 只代表點擊預約入口，不等於完成預約。

## UI Rev1 — 全站彈窗與表單美化（2026-12-25）

- 新增共用介面資源 `assets/nu-ui.css` 與 `assets/nu-ui.js`，套用建立/編輯頁、公開清單、客戶照片頁。
- 以自訂品牌色對話框取代網頁原生 alert/confirm/prompt；支援取消、Escape、焦點回復、長文捲動及手機下方彈出。
- 新增自訂單選選項清單與日期月曆，與既有 select/input 的值、change 事件與動態群組相容；現有案件篩選及編輯資料格式不變。
- 統一文字框、搜尋、密碼、文字區、唯讀欄位、勾選框、單選框、附件入口、按鈕與複製備援。美化照片燈箱與 PWA 安裝說明。
- 設備群組及已選照片移除增加取消/確認流程；刪除案件、刪除/匯入/還原範本採共用對話框。
- PWA cache 升級為 v1.0.8。保留 Netlify Functions、Cloudinary、網域及 GA4 配置。
- 作業系統檔案選擇器、鍵盤、瀏覽器/OS 的 PWA 安裝原生視窗由平台控制，不可由站內 CSS 改造。
- 部署後驗收：桌面與手機登入/登出、日期月曆、設備/品牌/機型選單、自訂項目、範本與檔案操作、公開清單搜尋排序、取消/確認刪除、照片燈箱、複製分享連結、PWA 更新。現版只改前端與 PWA 靜態快取；未變更資料庫和權限邏輯。
