// fetch 連不上時丟的是 TypeError，訊息是英文，換成看得懂的說法。
export default function errorText(e) {
  return e instanceof TypeError ? "連不上伺服器，請稍後再試" : e.message;
}
