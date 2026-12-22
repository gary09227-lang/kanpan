# 看盤記帳

台股看盤加個人記帳的網頁 app，用 GitHub Pages（`gh-pages` 分支）提供，手機「加入主畫面」即可安裝。

- 記帳資料只存在手機瀏覽器，不會上傳。
- `data/` 是每日收盤價，由 GitHub Actions 依 `.github/workflows/update.yml` 更新。
  來源：臺灣證券交易所、證券櫃檯買賣中心開放資料（政府資料開放授權條款）。
- 發票 QR Code 讀取使用 [jsQR](https://github.com/cozmo/jsQR)（Apache-2.0）。
