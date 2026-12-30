---
name: "千梅記帳 — 設計系統"
description: "以日本傳統色「千歳茶、梅鼠、蒸栗色、空色」為核心的手機優先記帳與收據掃描設計系統，結合溫潤紙張質感與清晰帳務層級。"
---

## Overview

千梅記帳（Senbai Ledger）是一款專為手機打造的「掃描收據記帳」應用設計系統。整體視覺靈感源自日本傳統染色工藝，以沉穩深邃的**千歳茶**作為墨色與主要操作重心，搭配柔和的**梅鼠**作為分類標籤與次要視覺節奏、溫潤的**蒸栗色**點綴重點摘要卡片，並以清朗的**空色（Salvia Blue）**作為旅遊行程、帳期與輔助狀態點綴，在乾淨的紙張底色上呈現如實體帳簿般的寧靜與條理。

風格定位為**溫潤極簡（Warm Editorial Minimalism）**：透過充足的留白、明確的數字等寬對齊，以及克制的色階層次，讓使用者在拍攝收據、核對明細與檢視月度支出時，能專注於金額與品項本身，減少視覺疲勞。

## Colors

色彩系統保留四款指定的日本傳統色（依 CMYK 實色數值精準轉換為 sRGB）作為品牌核心色票，所有「容器色（`-container`）」皆統一為該色系的淺色調（淺色模式）或深色調（深色模式），系統狀態色則採用獨立的低飽和標準紅、綠、橘。以下為完整色票與中文用途說明：

### 1. 品牌四色與主／輔色系（對應基礎色階）

| Token 鍵名 | 中文名稱 | 對應基礎色階（淺色 / 深色） | 實際用途說明 |
| :--- | :--- | :--- | :--- |
| `sensaicha` / `primary` | **千歳茶** | `deep-slate-olive-6` / `sulphur-yellow-6` | **僅限主要行動按鈕（Primary CTA）**（如「新增明細」、「編輯」、「儲存並確認」）、品牌頭像與深墨重點文字（淺色配 `white-1000`、深色配 `deep-slate-olive-6`），嚴禁與分類／篩選膠囊混用。 |
| `primary-container` | **千歳茶淺調／深調** | `deep-slate-olive-2` / `deep-slate-olive-5` | **選中／聚焦的分類與篩選膠囊（Selected Filter/Category Chip）**底色（無框線，淺色配 `on-primary-container` `#172713`），與實心主按鈕明確區分主次。 |
| `mushikuriiro` | **蒸栗色** | `sulphur-yellow-6`（標籤改用 `3` 階） | **非金額的重點狀態／強調標籤色**：作為標籤背景時選用 5 階以下（`sulphur-yellow-3` `#FBFBE0`）用於「待結清」、「使用中」、「預設」、「京都冬旅中」、「12 月帳期」等狀態標籤；原色 `sulphur-yellow-6` 亦用於深千歳茶頭像與深色底上的文字。 |
| `umenezu` / `secondary` | **梅鼠** | `light-brown-drab-6`（按鈕改用 `2` 階） | 品牌次要色票；介面中的次要操作按鈕統一改用淺調 `secondary-container`（`light-brown-drab-2`），維持輕量視覺層級。 |
| `secondary-container` | **梅鼠淺調／深調** | `light-brown-drab-2` / `light-brown-drab-10` | **第二重要按鈕（Secondary Button）**底色（淺色配 `deep-slate-olive-6`、深色配 `light-brown-drab-1`），用於「逐筆比對」、「補拍收據」、「列為零錢誤差」、「重拍」、「AI 重新辨識」與「+ 新增帳本」。 |
| `sorairo` / `tertiary` | **空色** | `salvia-blue-6`（容器改用 `2` 階） | 品牌第三輔色；凡與**金額、結算與數據統計**相關的主卡片與被動資訊標籤統一改用淺調 `tertiary-container`（`salvia-blue-2`），確保視覺語意一致。 |
| `tertiary-container` | **空色淺調／深調** | `salvia-blue-2` / `salvia-blue-10` | **所有金額與數據總覽卡片**（旅伴分帳「目前結算淨額」、對帳中心「明細總金額」、帳本總覽「本月跨帳本概覽」）與**被動資訊標籤**（如旅伴名單膠囊，淺色配 `deep-slate-olive-6`、深色配 `salvia-blue-1`）。 |

### 2. 表面層級與文字色（Surface & Text 對應基礎色階）

| Token 鍵名 | 對應基礎色階（淺色 / 深色） | 中文用途說明 |
| :--- | :--- | :--- |
| `background` / `surface` | `grey-3` / `grey-2`（深色 `black-13`） | **整體頁面底色與浮起卡片底色**：清單卡片、輸入框與未選中膠囊。 |
| `surface-container-lowest` | `white-1000`（深色 `deep-slate-olive-10`） | **最前層表面（純白）**：底部導覽列、底部固定操作列與彈窗輸入欄。 |
| `surface-container-low` | `grey-4`（深色 `black-12`） | **頁面最底層畫布**：襯托白色卡片自然浮現的頁面背景。 |
| `surface-container` / `high` / `highest` | `grey-5` / `grey-6` / `grey-7`（深色 `black-11` / `10` / `9`） | **多層次中性灰容器**：依序用於內嵌欄位底色、按鈕懸停回饋與進度條底軌。 |
| `surface-dim` / `surface-bright` / `variant` | `grey-6` / `grey-1` / `deep-slate-olive-1`（深色 `black-13` / `10` / `10`） | **壓暗與亮面變體**：抽屜背後壓暗層、強調亮面與備用輸入底色。 |
| `on-background` / `on-surface` | `black-13`（深色 `black-4`） | **主要文字與標題（炭黑）**：頁面標題、金額與內文。 |
| `on-surface-variant` | `black-9`（深色 `black-6`） | **次要說明文字（深灰）**：副標題、時間日期與未選中導覽圖示。 |
| `outline` / `outline-variant` | `deep-slate-olive-4` / `2`（深色 `black-7` / `9`） | **外框與細微輪廓線**：僅用於焦點外框或必要分隔線，不用於內文文字。 |
| `inverse-surface` / `on` / `primary` | `black-12` / `black-3` / `deep-slate-olive-2`（深色 `black-4` / `12` / `olive-5`） | **反轉深色浮層**：Toast 提示條底色與其上的淺色文字及強調連結。 |
| `shadow` / `scrim` | `black-13`（深色 `black-13`） | **陰影基底與半透明遮罩**：彈窗或底部抽屜開啟時的背景遮罩色。 |

### 3. 獨立系統狀態色（Error / Success / Warning 對應基礎色階）

| Token 鍵名 | 對應基礎色階（淺色 / 深色） | 中文名稱與用途說明 |
| :--- | :--- | :--- |
| `error` / `error-container` | `red-600` / `red-100`（深色 `red-300` / `red-800`） | **錯誤色**：金額模糊缺漏標籤、待確認異常紅點與錯誤提示（文字配 `white-1000`／`red-800`）。 |
| `success` / `success-container` | `green-700` / `green-100`（深色 `green-400` / `green-800`） | **成功色**：已核對項目徽章、無異常狀態與完成提示（文字配 `white-1000`／`green-900`）。 |
| `warning` / `warning-container` | `amber-700` / `amber-200`（深色 `amber-400` / `amber-800`） | **警告色**：疑似重複消費、未辨識支付方式提醒（文字配 `white-1000`／`amber-900`）。 |

### 4. 基礎色階（Color Primitives）

以下為語意色票底層的原始色階（Primitives），包含四款品牌主色的 10 階明暗色階、兩組中性灰階（1–13 階）、純白透明疊加色階（`white-100` 至 `white-1000`），以及獨立的成功／錯誤／警告 10 階色階（`100` 至 `1000`）：

| 色階群組 | 中文對應與階數 | 基準色（第 6 階 / 透明度 / 基準階） |
| :--- | :--- | :--- |
| `primitives.deep-slate-olive-1..10` | **千歳茶色階**（1–10 階） | `#172713`（第 6 階） |
| `primitives.light-brown-drab-1..10` | **梅鼠色階**（1–10 階） | `#B08699`（第 6 階） |
| `primitives.sulphur-yellow-1..10` | **蒸栗色階**（1–10 階） | `#F5F5B8`（第 6 階） |
| `primitives.salvia-blue-1..10` | **空色色階**（1–10 階） | `#96BFE6`（第 6 階） |
| `primitives.black-1..13` | **炭黑中性階**（1–13 階） | `#FFFFFF` → `#121212` |
| `primitives.grey-1..13` | **暖灰中性階**（1–13 階） | `#FFFFFF` → `#7D7D7D` |
| `primitives.white-100..1000` | **純白透明度階**（100–1000） | `5%` → `100%`（`#FFFFFF`） |
| `primitives.green-100..1000` | **成功綠階**（100–1000） | `#008043`（700）／`#EBFFEE`（100） |
| `primitives.red-100..1000` | **錯誤紅階**（100–1000） | `#C00F0C`（600）／`#FEE9E7`（100） |
| `primitives.amber-100..1000` | **警告琥珀階**（100–1000） | `#975102`（700）／`#FFF1C2`（200） |

```yaml
colors:
  # 四款 CMYK 校準品牌原色（對應至下方基礎色階第 6 階標準色）
  sensaicha: "{colors.primitives.deep-slate-olive-6}"     # 千歳茶 -> 主色（Primary）：僅限主要行動按鈕（Primary CTA）與品牌頭像
  umenezu: "{colors.primitives.light-brown-drab-6}"       # 梅鼠 -> 次要色（Secondary）：次要按鈕改用淺調 light-brown-drab-2
  mushikuriiro: "{colors.primitives.sulphur-yellow-6}"    # 蒸栗色 -> 強調色：非金額狀態標籤（待結清、使用中、預設、帳期）改用淺調 sulphur-yellow-3
  sorairo: "{colors.primitives.salvia-blue-6}"            # 空色 -> 第三輔色（Tertiary）：所有金額／結算／數據卡片與被動資訊標籤改用淺調 salvia-blue-2
  primitives:
    # Deep Slate Olive（千歳茶 1-10 階，第 6 階為標準色 #172713）
    deep-slate-olive-1: "#E8E9E7"
    deep-slate-olive-2: "#C7CBC6"
    deep-slate-olive-3: "#9BA29A"
    deep-slate-olive-4: "#6D776A"
    deep-slate-olive-5: "#414E3D"
    deep-slate-olive-6: "#172713"
    deep-slate-olive-7: "#142110"
    deep-slate-olive-8: "#101C0D"
    deep-slate-olive-9: "#0D160B"
    deep-slate-olive-10: "#0A1209"
    # Light Brown Drab（梅鼠 1-10 階，第 6 階為標準色 #B08699）
    light-brown-drab-1: "#F7F3F5"
    light-brown-drab-2: "#ECE2E7"
    light-brown-drab-3: "#DDCBD3"
    light-brown-drab-4: "#CDB3BF"
    light-brown-drab-5: "#BE9CAB"
    light-brown-drab-6: "#B08699"
    light-brown-drab-7: "#967282"
    light-brown-drab-8: "#7D5F6D"
    light-brown-drab-9: "#644C57"
    light-brown-drab-10: "#4F3C45"
    # Sulphur Yellow（蒸栗色 1-10 階，第 6 階為標準色 #F5F5B8）
    sulphur-yellow-1: "#FEFEF8"
    sulphur-yellow-2: "#FDFDEE"
    sulphur-yellow-3: "#FBFBE0"
    sulphur-yellow-4: "#F9F9D2"
    sulphur-yellow-5: "#F7F7C5"
    sulphur-yellow-6: "#F5F5B8"
    sulphur-yellow-7: "#D0D09C"
    sulphur-yellow-8: "#AEAE83"
    sulphur-yellow-9: "#8C8C69"
    sulphur-yellow-10: "#6E6E53"
    # Salvia Blue（空色 1-10 階，第 6 階為標準色 #96BFE6）
    salvia-blue-1: "#F5F9FD"
    salvia-blue-2: "#E6F0F9"
    salvia-blue-3: "#D2E3F4"
    salvia-blue-4: "#BDD7EF"
    salvia-blue-5: "#A9CBEB"
    salvia-blue-6: "#96BFE6"
    salvia-blue-7: "#80A2C4"
    salvia-blue-8: "#6B88A3"
    salvia-blue-9: "#566D83"
    salvia-blue-10: "#445667"
    # Black（炭黑中性階 1-13）
    black-1: "#FFFFFF"
    black-2: "#FDFDFD"
    black-3: "#F6F6F6"
    black-4: "#F1F1F1"
    black-5: "#DBDBDB"
    black-6: "#C4C4C4"
    black-7: "#949494"
    black-8: "#656565"
    black-9: "#525252"
    black-10: "#363636"
    black-11: "#2E2E2E"
    black-12: "#252525"
    black-13: "#121212"
    # Grey（灰階中性階 1-13）
    grey-1: "#FFFFFF"
    grey-2: "#FEFEFE"
    grey-3: "#FAFAFA"
    grey-4: "#F7F7F7"
    grey-5: "#ECECEC"
    grey-6: "#DFDFDF"
    grey-7: "#C5C5C5"
    grey-8: "#ABABAB"
    grey-9: "#A0A0A0"
    grey-10: "#919191"
    grey-11: "#8D8D8D"
    grey-12: "#878787"
    grey-13: "#7D7D7D"
    # White（純白 #FFFFFF 透明度階 100-1000：5% 至 100%）
    white-100: "rgba(255, 255, 255, 0.05)"
    white-200: "rgba(255, 255, 255, 0.10)"
    white-300: "rgba(255, 255, 255, 0.20)"
    white-400: "rgba(255, 255, 255, 0.40)"
    white-500: "rgba(255, 255, 255, 0.70)"
    white-600: "rgba(255, 255, 255, 0.80)"
    white-700: "rgba(255, 255, 255, 0.85)"
    white-800: "rgba(255, 255, 255, 0.90)"
    white-900: "rgba(255, 255, 255, 0.95)"
    white-1000: "#FFFFFF"
    # Green（成功綠階 100-1000）
    green-100: "#EBFFEE"
    green-200: "#CFF7D3"
    green-300: "#AFF4C6"
    green-400: "#85E0A3"
    green-500: "#14AE5C"
    green-600: "#009951"
    green-700: "#008043"
    green-800: "#02542D"
    green-900: "#024023"
    green-1000: "#062D1B"
    # Red（錯誤紅階 100-1000）
    red-100: "#FEE9E7"
    red-200: "#FDD3D0"
    red-300: "#FCB3AD"
    red-400: "#F4776A"
    red-500: "#EC221F"
    red-600: "#C00F0C"
    red-700: "#900B09"
    red-800: "#690807"
    red-900: "#4D0B0A"
    red-1000: "#300603"
    # Amber（警告琥珀階 100-1000）
    amber-100: "#FFFBEB"
    amber-200: "#FFF1C2"
    amber-300: "#FFE8A3"
    amber-400: "#E8B931"
    amber-500: "#E5A000"
    amber-600: "#BF6A02"
    amber-700: "#975102"
    amber-800: "#682D03"
    amber-900: "#522504"
    amber-1000: "#401B01"
  light:
    primary: "{colors.primitives.deep-slate-olive-6}"                 # 主要色（千歳茶）：僅限主要 CTA 按鈕與品牌頭像底色
    on-primary: "{colors.primitives.white-1000}"                      # 主要色上的文字／圖示（純白）
    primary-container: "{colors.primitives.deep-slate-olive-2}"       # 主要色容器（千歳茶 2 階）：選中／聚焦的分類與篩選膠囊底色
    on-primary-container: "{colors.primitives.deep-slate-olive-6}"    # 主要色容器上的文字／圖示（千歳茶）
    secondary: "{colors.primitives.light-brown-drab-6}"               # 次要色（梅鼠）：旅伴人數標籤、飲食／住宿分類圖示底色
    on-secondary: "{colors.primitives.deep-slate-olive-6}"            # 次要色上的文字／圖示（千歳茶）
    secondary-container: "{colors.primitives.light-brown-drab-2}"     # 次要色容器（梅鼠 2 階）：次要標籤或柔和分類底色
    on-secondary-container: "{colors.primitives.deep-slate-olive-6}"  # 次要色容器上的文字／圖示（千歳茶）
    tertiary: "{colors.primitives.salvia-blue-6}"                     # 第三輔色（空色）：帳期膠囊、交通與匯率輔助標籤
    on-tertiary: "{colors.primitives.deep-slate-olive-6}"             # 第三輔色上的文字／圖示（千歳茶）
    tertiary-container: "{colors.primitives.salvia-blue-2}"           # 第三輔色容器（空色 2 階）：輔助資訊提示底色
    on-tertiary-container: "{colors.primitives.deep-slate-olive-6}"   # 第三輔色容器上的文字／圖示（千歳茶）
    error: "{colors.primitives.red-600}"                                # 錯誤色（red-600）：異常金額、待確認紅點徽章、錯誤文字
    on-error: "{colors.primitives.white-1000}"                        # 錯誤色上的文字／圖示（純白）
    error-container: "{colors.primitives.red-100}"                    # 錯誤容器（red-100 淡紅底色）：模糊缺漏標籤、異常卡片底色
    on-error-container: "{colors.primitives.red-800}"                 # 錯誤容器上的文字／圖示（red-800 深紅）
    background: "{colors.primitives.grey-3}"                          # 整體頁面背景（淺灰白）
    on-background: "{colors.primitives.black-13}"                     # 頁面背景上的主要文字（炭黑）
    surface: "{colors.primitives.grey-2}"                             # 浮起卡片底色（極淺紙白）：清單項目、輸入框、未選中膠囊
    surface-dim: "{colors.primitives.grey-6}"                         # 較暗表面色（中灰）：壓暗背景或抽屜背後層
    surface-bright: "{colors.primitives.grey-1}"                      # 較亮表面色（純白）：強調亮面
    surface-container-lowest: "{colors.primitives.white-1000}"          # 最前層表面（純白）：底部導覽列、固定操作列、彈窗輸入欄
    surface-container-low: "{colors.primitives.grey-4}"               # 頁面底層畫布（淺灰）：各頁面最底層背景
    surface-container: "{colors.primitives.grey-5}"                   # 預設容器層（柔和灰）：次要分區或內嵌欄位底色
    surface-container-high: "{colors.primitives.grey-6}"              # 高階容器層（中灰）：按鈕懸停或次要卡片底色
    surface-container-highest: "{colors.primitives.grey-7}"           # 最高階容器層（深灰）：進度條底軌、分隔襯底
    on-surface: "{colors.primitives.black-13}"                        # 表面上的主要文字與標題（炭黑）
    surface-variant: "{colors.primitives.deep-slate-olive-1}"         # 變體表面色（淡千歳茶灰）：備用分隔或次要輸入底色
    on-surface-variant: "{colors.primitives.black-9}"                 # 表面上的次要說明文字、副標題與未選中圖示（深灰）
    outline: "{colors.primitives.deep-slate-olive-4}"                 # 外框線色（千歳茶 4 階，通過 4.5:1 對比）
    outline-variant: "{colors.primitives.deep-slate-olive-2}"         # 淡外框線色（千歳茶 2 階）：細微輪廓或裝飾線
    inverse-surface: "{colors.primitives.black-12}"                   # 反轉表面（深炭灰）：用於 Toast 提示條或深色浮層
    inverse-on-surface: "{colors.primitives.black-3}"                 # 反轉表面上的文字（淺灰白）
    inverse-primary: "{colors.primitives.deep-slate-olive-2}"         # 反轉主色（千歳茶 2 階）：深色浮層上的連結／強調文字
    shadow: "{colors.primitives.black-13}"                            # 陰影基底色（本系統採無陰影分層，僅保留基準）
    scrim: "{colors.primitives.black-13}"                             # 遮罩層顏色（彈窗或底部抽屜背後的半透明黑幕）
    success: "{colors.primitives.green-700}"                            # 成功色（green-700）：已結清文字、成功圖示
    on-success: "{colors.primitives.white-1000}"                      # 成功色上的文字／圖示（純白）
    success-container: "{colors.primitives.green-100}"                # 成功容器（green-100 淡綠底）：已核對徽章、完成提示條、無異常空狀態圓徽
    on-success-container: "{colors.primitives.green-900}"             # 成功容器上的文字／圖示（green-900 深綠）
    warning: "{colors.primitives.amber-700}"                            # 警告色（amber-700）：疑似重複提示文字、警示圖示
    on-warning: "{colors.primitives.white-1000}"                      # 警告色上的文字／圖示（純白）
    warning-container: "{colors.primitives.amber-200}"                # 警告容器（amber-200 淡杏黃底）：未辨識支付／疑似重複提示底色
    on-warning-container: "{colors.primitives.amber-900}"             # 警告容器上的文字／圖示（amber-900 深棕橘）
  dark:
    primary: "{colors.primitives.sulphur-yellow-6}"                   # 深色模式主要色（蒸栗色）：深底上的高對比主行動按鈕與亮點
    on-primary: "{colors.primitives.deep-slate-olive-6}"              # 深色模式主要色上的文字（千歳茶）
    primary-container: "{colors.primitives.deep-slate-olive-5}"       # 深色模式主要色容器（千歳茶 5 階）：摘要卡片或主容器底色
    on-primary-container: "{colors.primitives.sulphur-yellow-6}"      # 深色模式主要色容器上的文字（蒸栗色）
    secondary: "{colors.primitives.light-brown-drab-6}"               # 深色模式次要色（梅鼠）：次要標籤與旅伴輔助
    on-secondary: "{colors.primitives.deep-slate-olive-6}"            # 深色模式次要色上的文字（千歳茶）
    secondary-container: "{colors.primitives.light-brown-drab-10}"    # 深色模式次要色容器（梅鼠 10 階）：柔和次要區塊
    on-secondary-container: "{colors.primitives.light-brown-drab-1}"  # 深色模式次要色容器上的文字（梅鼠 1 階）
    tertiary: "{colors.primitives.salvia-blue-6}"                     # 深色模式第三輔色（空色）：帳期與匯率標籤
    on-tertiary: "{colors.primitives.deep-slate-olive-6}"             # 深色模式第三輔色上的文字（千歳茶）
    tertiary-container: "{colors.primitives.salvia-blue-10}"          # 深色模式第三輔色容器（空色 10 階）：輔助資訊底色
    on-tertiary-container: "{colors.primitives.salvia-blue-1}"        # 深色模式第三輔色容器上的文字（空色 1 階）
    error: "{colors.primitives.red-300}"                                # 深色模式錯誤色（red-300 柔和淺紅）：異常文字與警告標示
    on-error: "{colors.primitives.red-900}"                           # 深色模式錯誤色上的文字（red-900 深紅）
    error-container: "{colors.primitives.red-800}"                    # 深色模式錯誤容器（red-800 深磚紅底）：異常卡片底色
    on-error-container: "{colors.primitives.red-100}"                 # 深色模式錯誤容器上的文字（red-100 淡粉紅）
    background: "{colors.primitives.black-13}"                        # 深色模式整體頁面背景（炭黑）
    on-background: "{colors.primitives.black-4}"                      # 深色模式頁面背景上的主要文字（淺灰白）
    surface: "{colors.primitives.black-13}"                           # 深色模式預設表面（炭黑）
    surface-dim: "{colors.primitives.black-13}"                       # 深色模式較暗表面（炭黑）
    surface-bright: "{colors.primitives.black-10}"                    # 深色模式較亮表面（中炭灰）：浮層或高亮卡片
    surface-container-lowest: "{colors.primitives.deep-slate-olive-10}" # 深色模式最底層（極深千歳茶）
    surface-container-low: "{colors.primitives.black-12}"             # 深色模式低層容器（深炭灰）
    surface-container: "{colors.primitives.black-11}"                 # 深色模式預設卡片層（炭灰卡片）
    surface-container-high: "{colors.primitives.black-10}"            # 深色模式高階卡片層（中炭灰）
    surface-container-highest: "{colors.primitives.black-9}"          # 深色模式最高階容器（淺炭灰）：進度條底軌、選中底色
    on-surface: "{colors.primitives.black-4}"                         # 深色模式表面上的主要文字（淺灰白）
    surface-variant: "{colors.primitives.black-10}"                   # 深色模式變體表面（中炭灰）
    on-surface-variant: "{colors.primitives.black-6}"                 # 深色模式次要說明文字與副標題（淺灰）
    outline: "{colors.primitives.black-7}"                            # 深色模式外框線色（中灰）
    outline-variant: "{colors.primitives.black-9}"                    # 深色模式淡外框線色（深灰）
    inverse-surface: "{colors.primitives.black-4}"                    # 深色模式反轉表面（淺灰白 Toast）
    inverse-on-surface: "{colors.primitives.black-12}"                # 深色模式反轉表面上的文字（深炭灰）
    inverse-primary: "{colors.primitives.deep-slate-olive-5}"         # 深色模式反轉主色（千歳茶 5 階）
    shadow: "{colors.primitives.black-13}"                            # 深色模式陰影基底色（炭黑）
    scrim: "{colors.primitives.black-13}"                             # 深色模式遮罩層顏色（炭黑）
    success: "{colors.primitives.green-400}"                            # 深色模式成功色（green-400 柔和淺綠）
    on-success: "{colors.primitives.green-1000}"                      # 深色模式成功色上的文字（green-1000 深綠）
    success-container: "{colors.primitives.green-800}"                # 深色模式成功容器（green-800 深綠底）
    on-success-container: "{colors.primitives.green-100}"             # 深色模式成功容器上的文字（green-100 淡綠白）
    warning: "{colors.primitives.amber-400}"                            # 深色模式警告色（amber-400 柔和暖橘）
    on-warning: "{colors.primitives.amber-1000}"                      # 深色模式警告色上的文字（amber-1000 深棕橘）
    warning-container: "{colors.primitives.amber-800}"                # 深色模式警告容器（amber-800 深琥珀底）
    on-warning-container: "{colors.primitives.amber-200}"             # 深色模式警告容器上的文字（amber-200 淡杏黃）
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

- **雙按鈕配置**：並排雙按鈕時，次要操作置於左側、主要行動按鈕（Primary CTA）置於右側，對齊單手拇指操作與視覺優先順序。
- **底部導覽列順序**：固定四頁籤由左至右依序為「對帳 / 掃描 / 異常 / 分帳」（分帳置於最右側）。
- **收據明細列表規範**：採無分類圖示的純淨排版；對帳與異常檢視僅顯示收據原始幣別與金額（不另列換算台幣金額）；長店名與旅伴姓名皆套用單行截斷（`truncate`）與右側金額 `shrink-0` 保護，分帳應收回份數簡寫為 `×2`。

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

採用**純無邊框色階分層（Borderless Tonal Layers）**取代線框、分隔線與厚重陰影，模擬紙張層疊的觸感：淺色模式頁面背景使用 `background`（`#FAFAFA`），次級區塊底層使用 `surface-container-low`（`#F7F7F7`），清單卡片、未選中篩選膠囊、帳本標籤與輸入框使用 `surface`（`#FEFEFE`）自然浮現；底部導覽列與固定操作列則使用 `surface-container-lowest`（`#FFFFFF`）維持最前層級。

- **非金額狀態／強調標籤**：使用蒸栗色 `< 5` 階 `sulphur-yellow-3`（`#FBFBE0`），用於「待結清」、「使用中」、「預設」、「京都冬旅中」、「12 月帳期」等狀態標籤。
- **金額總覽與被動資訊**：使用空色 `tertiary-container` / `salvia-blue-2`（`#E6F0F9`），統一用於所有金額與數據統計主卡片（如旅伴分帳「目前結算淨額」、對帳中心「明細總金額」、帳本總覽「本月跨帳本概覽」）與旅伴名單等被動資訊標籤。
- **互動層級區分**：主要行動按鈕（Primary CTA）專屬於千歳茶 `sensaicha`（`#172713` 搭 `#FFFFFF` 文字）；次要按鈕（Secondary）採用梅鼠淺色容器 `secondary-container` / `light-brown-drab-2`（`#ECE2E7` 搭 `#172713` 文字）；選中的篩選與分類膠囊則採用無邊框 `primary-container` / `deep-slate-olive-2`（`#C7CBC6` 搭 `#172713` 加粗文字）。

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
- [x] Token 基礎：`src/index.css` CSS variables + `tailwind.config.js` 對接（含完整 primitives、千歳茶／梅鼠／蒸栗色／空色語意色與容器色、表面層級、狀態色、light/dark 語意 tokens、字體／圓角／motion tokens；既有 `slate-*` class 保留相容並對齊新 primitives）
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
- [x] 對帳頁試做新版視覺：支付方式膠囊列（選中 `primary-container`）、空色「明細總金額」卡片、梅鼠次要按鈕（`Button variant="secondary"`）＋千歳茶主按鈕、蒸栗色支付方式標籤與原幣別金額；既有日期範圍、卡片帳單比對／匯率／分組編輯／新增卡片功能全保留；`Button` 新增 `secondary` variant，`ReceiptCard` 匯出 `StatusBadges`／`paymentSummary` 供對帳列表沿用
- [x] Tailwind 圓角維持預設（不覆蓋 `borderRadius`；`design.md` 的 `rounded` 僅作尺度參考，避免對話框／按鈕圓角過大）
- [x] 全頁面視覺對齊（2026-12-30）：共用 header/tab bar 改為 `surface-container-low` / `surface-container-lowest` 語意色、旅程膠囊與千歳茶頭像；收據／異常／分帳／逐筆比對／登入／編輯頁移除重複頁標並改用 design tokens（字級、`on-surface-variant`、`tertiary-container` 結算卡、`secondary` 次要按鈕）；`Card` 預設改為無邊框色階分層（`bg-surface rounded-lg`）；全站清除殘留 `slate-*`／`bg-white` 硬編碼（僅保留語意 token／測試無關程式碼）。功能與流程不變।
- [x] 用詞對齊 Overview（2026-12-30）：產品定位為「掃描收據記帳與帳單核對」，旅遊為場景之一；UI 與產品規格統一以「帳本」取代「旅程」、「起始日／結束日」取代「出發日／回國日」，內部 `Trip` / `tripId` 欄位與同步格式不變
- [ ] 重複 pattern 抽出（PageHeader/EmptyState/SummaryCard）— 元件重複 2-3 次再做
- [ ] Storybook — 元件約 20+ 或多人協作時再做

### 下一步規則（什麼時候做什麼）
- **現在**：新功能一律使用既有 token + `src/components/ui/*`，不要新增硬編碼顏色/圓角/字級。
- **有零散硬編碼顏色時**：優先收回 semantic token（primary/secondary/tertiary/surface-container-*）。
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
