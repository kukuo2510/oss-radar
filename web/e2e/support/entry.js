// 正式版入口。預設 "/"；E2E_ENTRY=/app.html 可讓同一套測試改跑新版。
// PowerShell：$env:E2E_ENTRY='/app.html'（Git Bash 會把 / 開頭的值改成磁碟路徑）。
export const ENTRY = process.env.E2E_ENTRY || "/";
