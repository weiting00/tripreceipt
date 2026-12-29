---
name: "千梅記帳 — 設計系統"
description: "以日本傳統色「千斎茶、梅鼠、蒸栗色」為核心的手機優先記帳與收據掃描設計系統，結合溫潤紙張質感與清晰帳務層級。"
---

## Overview

千梅記帳（Senbai Ledger）是一款專為手機打造的「掃描收據記帳」應用設計系統。整體視覺靈感源自日本傳統染色工藝，以沉穩的**千斎茶**作為墨色與主要操作重心，搭配柔和的**梅鼠**作為分類標籤與次要視覺節奏，並以溫潤的**蒸栗色**點綴重點卡片與收據高亮區塊，在溫暖的米白紙張底色上呈現如實體帳簿般的寧靜與條理。

風格定位為**溫潤極簡（Warm Editorial Minimalism）**：透過充足的留白、明確的數字等寬對齊，以及克制的色階層次，讓使用者在拍攝收據、核對明細與檢視月度支出時，能專注於金額與品項本身，減少視覺疲勞。

## Colors

色彩系統保留三款指定的日本傳統色作為品牌核心色票，並依此推導出符合 WCAG AA 對比標準（>= 4.5:1）的淺色與深色語意角色。預設以淺色紙張模式（Light Mode）為主，深色模式則以深邃的千斎茶中性灰綠為基底，避免純黑帶來的刺眼感。

- **千斎茶 (`sensaicha`, `#21261E`)**：深沉的墨綠橄欖色，用於品牌主容器、重點金額與深色文字基礎。
- **梅鼠 (`umenezu`, `#9B7F86`)**：帶灰調的柔紫褐，用於分類標籤、次要狀態與圖表輔助色。
- **蒸栗色 (`mushikuriiro`, `#EBE6B8`)**：柔和的暖黃米色，用於收據掃描提示區、重點摘要卡片與高亮標記。

```yaml
colors:
  sensaicha: "#21261E"
  umenezu: "#9B7F86"
  mushikuriiro: "#EBE6B8"
  light:
    primary: "#0C110A"
    on-primary: "#FFFFFF"
    primary-container: "#21261E"
    on-primary-container: "#888D82"
    secondary: "#71585E"
    on-secondary: "#FFFFFF"
    secondary-container: "#FCDAE2"
    on-secondary-container: "#775E64"
    tertiary: "#62603C"
    on-tertiary: "#FFFFFF"
    tertiary-container: "#B1AD83"
    on-tertiary-container: "#434120"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    error-container: "#FFDAD6"
    on-error-container: "#93000A"
    background: "#FAFAF2"
    on-background: "#1B1C17"
    surface: "#FAFAF2"
    surface-dim: "#DBDAD3"
    surface-bright: "#FAFAF2"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#F5F4EC"
    surface-container: "#EFEEE6"
    surface-container-high: "#E9E8E1"
    surface-container-highest: "#E3E3DB"
    on-surface: "#1B1C17"
    surface-variant: "#E2E3DB"
    on-surface-variant: "#454842"
    outline: "#757871"
    outline-variant: "#C5C7BF"
    inverse-surface: "#30312C"
    inverse-on-surface: "#F2F1E9"
    inverse-primary: "#C3C8BC"
    shadow: "#000000"
    scrim: "#000000"
    success: "#006D39"
    on-success: "#FFFFFF"
    success-container: "#9AF6B3"
    on-success-container: "#00210D"
    warning: "#835400"
    on-warning: "#FFFFFF"
    warning-container: "#FFDDB5"
    on-warning-container: "#2A1800"
  dark:
    primary: "#C3C8BC"
    on-primary: "#2D3229"
    primary-container: "#21261E"
    on-primary-container: "#888D82"
    secondary: "#DEBEC6"
    on-secondary: "#3F2B31"
    secondary-container: "#5A4349"
    on-secondary-container: "#D0B0B8"
    tertiary: "#CDC89C"
    on-tertiary: "#333112"
    tertiary-container: "#B1AD83"
    on-tertiary-container: "#434120"
    error: "#FFB4AB"
    on-error: "#690005"
    error-container: "#93000A"
    on-error-container: "#FFDAD6"
    background: "#12140F"
    on-background: "#E3E3DB"
    surface: "#12140F"
    surface-dim: "#12140F"
    surface-bright: "#383A34"
    surface-container-lowest: "#0D0F0A"
    surface-container-low: "#1B1C17"
    surface-container: "#1F201B"
    surface-container-high: "#292B26"
    surface-container-highest: "#343530"
    on-surface: "#E3E3DB"
    surface-variant: "#454842"
    on-surface-variant: "#C5C7BF"
    outline: "#8F928A"
    outline-variant: "#454842"
    inverse-surface: "#E3E3DB"
    inverse-on-surface: "#30312C"
    inverse-primary: "#5B6056"
    shadow: "#000000"
    scrim: "#000000"
    success: "#7FDA99"
    on-success: "#00391B"
    success-container: "#005229"
    on-success-container: "#9AF6B3"
    warning: "#FFB957"
    on-warning: "#462B00"
    warning-container: "#643F00"
    on-warning-container: "#FFDDB5"
```

## Typography

字體策略採**中英文雙語搭配**（共 3 款 Google Fonts）：
- **英文標題與品牌展示（Display / Headline）**：使用 **Gelasio** 襯線體，營造編輯感與帳簿的沉靜氣質。
- **中文介面內文與標籤（Title / Body / Label）**：使用 **Noto Sans TC（思源黑體）**，確保繁體中文在手機小螢幕上的清晰易讀性與筆畫均衡。
- **帳務數字與日期（Mono）**：使用 **Spline Sans Mono** 搭配 `tabular-nums`，確保收據金額、日期時間與發票號碼垂直對齊。

```yaml
typography:
  display-lg:
    fontFamily: "Gelasio"
    fontSize: 40px
    fontWeight: 700
    lineHeight: 48px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Gelasio"
    fontSize: 30px
    fontWeight: 700
    lineHeight: 38px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Gelasio"
    fontSize: 28px
    fontWeight: 600
    lineHeight: 36px
    letterSpacing: -0.25px
  headline-lg-mobile:
    fontFamily: "Gelasio"
    fontSize: 24px
    fontWeight: 600
    lineHeight: 32px
    letterSpacing: -0.2px
  headline-md:
    fontFamily: "Gelasio"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: 0px
  title-lg:
    fontFamily: "Noto Sans TC"
    fontSize: 18px
    fontWeight: 700
    lineHeight: 26px
    letterSpacing: 0px
  title-md:
    fontFamily: "Noto Sans TC"
    fontSize: 16px
    fontWeight: 700
    lineHeight: 24px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Noto Sans TC"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 26px
    letterSpacing: 0px
  body-md:
    fontFamily: "Noto Sans TC"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 22px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Noto Sans TC"
    fontSize: 14px
    fontWeight: 700
    lineHeight: 20px
    letterSpacing: 0px
  label-md:
    fontFamily: "Noto Sans TC"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.2px
  label-sm:
    fontFamily: "Noto Sans TC"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.2px
  mono-lg:
    fontFamily: "Spline Sans Mono"
    fontSize: 24px
    fontWeight: 700
    lineHeight: 30px
    letterSpacing: -0.5px
  mono-md:
    fontFamily: "Spline Sans Mono"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0px
```

## Layout & Spacing

以手機單手操作（390px 基準寬度）為優先，採用單欄流式格線（Fluid Grid）與 20px 頁面安全邊距。所有內距與元素間距嚴格遵守 4px / 8px 倍數節奏，元件內部間距與頁面區塊間距明確區分，確保畫面呼吸感一致。

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 40px
  page-margin: 20px
```

## Elevation & Depth

採用**色階分層（Tonal Layers）**取代厚重陰影，模擬紙張層疊的觸感：頁面底層使用 `surface`，次要資訊區塊使用 `surface-container-low`，強調卡片與輸入框則使用 `surface-container-lowest` 或 `surface-container`。僅在需要明確區隔收據明細或表單邊界時，輔以 `outline-variant` 的 1px 細邊框；底部懸浮導覽列與主要掃描按鈕可搭配極輕微的環境陰影維持層級。

## Shapes

圓角語言溫潤而不失俐落：小型標籤與輸入框採用中度圓角維持表單精準度，主按鈕與卡片採用較柔和的圓角呼應日常記帳的親切感。

```yaml
rounded:
  sm: 6px
  DEFAULT: 10px
  md: 12px
  lg: 16px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

動態節奏沉穩且即時。按鈕按壓與標籤切換在 120ms 內給予回饋；收據掃描結果展開與底部抽屜進場則採減速曲線，營造紙張輕輕落下的質感。所有動畫皆尊重 `prefers-reduced-motion`，僅針對 `transform` 與 `opacity` 進行轉場。

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 240ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 160ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **語氣**：沉靜、親切、不說教。以清晰直白的繁體中文協助使用者核對消費，避免過度活潑的感嘆號或金融術語。
- **行動標籤**：按鈕一律使用具體動詞片語，例如「開始掃描收據」、「儲存這筆消費」、「檢視本月明細」，避免「確定」、「送出」等模糊字眼。
- **金額與日期格式**：金額統一標示為 `NT$ 1,280`，日期採用 `2026/12/20` 或「今天 14:20」，並強制套用等寬數字（`tabular-nums`）。
- **空狀態與錯誤提示**：當收據辨識不清時，溫和說明原因並提供「重新拍攝」或「手動輸入金額」的下一步選項。

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Chip** → `@components/chip.html` — `chip-action`, `chip-input`, `chip-with-icon`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`

---

## Working Notes (for future AI / 開發備註)

這份文件是視覺方向參考；實作以現有專案的 **Tailwind + shadcn/Radix** 為準，不另造 UI primitive。

### 目前進度（做到哪裡就更新這裡）
- [x] Token 基礎：`src/index.css` CSS variables + `tailwind.config.js` 對接（含暖色 slate、sensaicha primary、語意色、字體、soft shadow；圓角維持 Tailwind/shadcn 預設）
- [x] shadcn 元件沿用：`src/components/ui/*`（Button/Card/Badge/Input/Tabs/Dialog/Select/Switch）
- [x] 主要硬編碼狀態色已收回 semantic token（success/warn/danger）
- [x] 收據頁 spacing/字級已先對齊（page `px-5 py-5`、section gap、card `p-4`）
- [x] 其他頁 spacing/字級對齊（對帳/異常/逐筆比對/編輯頁）
- [x] 登入改為獨立登入頁（Supabase 已設定但未登入時先顯示）
- [x] 登入維持 Email 連結流程（目前 Supabase 內建信件範本不可編輯，不顯示驗證碼入口，避免誤導）
- [x] 視覺／UX 檢查工具：`agent-browser`（A，只讀健檢）＋ `@axe-core/playwright` + tap-target 檢查（D，長期守門，`npm run test:e2e`）
- [x] 可讀性修正：最小字級調至 12px；warm neutral `slate-400/500` 與 `--muted-foreground` 對比收到 WCAG AA（6 頁 axe color-contrast = 0）
- [x] 觸控區修正：Button/Tabs/Input/Select/Dialog 關閉與 header 控制 ≥ 44×44px（Apple HIG 44pt；WCAG 2.2 AA 下限 24px），11 個 e2e 檢查全過
- [x] 分帳 tab：獨立帳本、JPY 預設／TWD 可選且分幣別結算、Dashboard 大標示（無明細／結算 Tabs）、分帳頁拍收據／導入已掃描收據並選「誰付的」決定是否進個人對帳、旅伴新增停用（不邀請同步）；已連結收據／分帳的金額分歧與刪除皆由共用 Dialog 交使用者決定；沿用既有 `src/components/ui/*` 與 token，26 個 e2e 檢查全過
- [x] iOS 狀態列：iOS 26/27 不再用 `theme-color`／`apple-mobile-web-app-status-bar-style` 上色，改取 `body`/`html` 背景或頂部固定元素顏色（[WebKit bug 325807](https://bugs.webkit.org/show_bug.cgi?id=325807)、[ios-pwa-top-blur](https://github.com/rexdotsh/ios-pwa-top-blur)、[aifarmerjapan](https://aifarmerjapan.com/en/iphone-home-screen-app-status-bar-color/)）；故 `body` 用 `var(--card)`（白）與白色 header 同色，內文區維持 `bg-slate-50`，保留既有 meta
- [ ] 重複 pattern 抽出（PageHeader/EmptyState/SummaryCard）— 元件重複 2-3 次再做
- [ ] Storybook — 元件約 20+ 或多人協作時再做

### 下一步規則（什麼時候做什麼）
- **現在**：新功能一律使用既有 token + `src/components/ui/*`，不要新增硬編碼顏色/圓角/字級。
- **有零散硬編碼顏色時**：優先收回 semantic token（primary/success/warn/danger/muted）。
- **頁面開始不一致時**：先統一 spacing/字級規則（頁邊距 20px、區塊 20/24px、卡片 16px）。
- **元件重複 2-3 次時**：抽成 pattern/component（例如 PageHeader、EmptyState、SummaryCard），不要太早抽象。
- **元件變多（約 20+）或多人協作時**：再考慮 Storybook；目前規模不需要。
- **加新設計風格前**：先確認是否改 token 即可；不要直接改頁面邏輯。

### 避免 AI 自己發明元件（重要）
- 先找 `src/components/ui/*` 有沒有現成元件；有就直接用，不要新造。
- 需要新 UI 時，優先用 shadcn/Radix 同風格新增到 `src/components/ui/*`，不要在頁面裡寫一次性客製元件。
- 不能因為「比較快」就跳過設計系統自己寫 `div` + 一堆 class 當按鈕/輸入框/彈窗。
- 新增元件前先檢查 design.md / 現有頁面是否已有同樣 pattern；有就沿用。
- 若真的需要新元件，補在 `src/components/ui/*` 或明確命名的共用元件，並在這份 notes 更新。
