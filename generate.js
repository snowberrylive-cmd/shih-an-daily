const fs = require("fs");

(async () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("找不到 GEMINI_API_KEY，請確認 Settings > Secrets > Actions 已設定");
  }

  const issues = JSON.parse(fs.readFileSync("issues.json", "utf8"));
  const nextIssue = (issues[0]?.issue || 350) + 1;
  const now = new Date(Date.now() + 8 * 3600 * 1000);
  const weekdays = ["星期日", "星期一", "星期二", "星期三", "星期四", "星期五", "星期六"];
  const dateStr = `${now.getUTCFullYear()} 年 ${now.getUTCMonth() + 1} 月 ${now.getUTCDate()} 日 ${weekdays[now.getUTCDay()]}`;

  const prompt = `你是「時安編輯室」，請為讀者「雪兒」撰寫第 ${nextIssue} 期《時安日報》（日期：${dateStr}）。
請善用 Google 搜尋查詢過去 24 小時最新資訊，包含：
1. 澳門今日天氣預報與簡短出門提醒；
2. 過去一天最新美股與台股財經重點，並引用經濟學者或知名財經機構/人士觀點；
3. 共 4 則國際新聞（每則約70~100字）：前 2 則為「重要國際政經或科技大事」，後 2 則為「有趣、新奇或溫暖的國際文化／科學／生活趣聞」；
4. 從「設計色彩、AI創作工具、藝文生活、流行音樂、流行小物、保養品與香氛、熱門美甲款式精選」中，根據期數輪流挑選1個主題（避免與前一期重複），撰寫3個具體、有美感細節的精選推薦（若是美甲款式，請包含色系搭配、甲型與季節質感描述），並為每個項目提供2~3個精準的英文攝影搜尋關鍵字（image_keyword）；
5. 時安編輯室溫暖、不說教的簡短今日小語。

務必只輸出純 JSON 物件（不要任何 markdown 標記或解釋文字），結構完全符合以下格式：
{
  "issue": ${nextIssue},
  "date": "${dateStr}",
  "lunar": "對應農曆日期",
  "edition": "澳門・台北 雙城晨刊",
  "headline": "頭版主標題",
  "lead": "頭版導言摘要",
  "us_news": [{"title": "美股重點1", "text": "內容"}, {"title": "美股重點2", "text": "內容"}],
  "tw_news": [{"title": "台股重點1", "text": "內容"}, {"title": "台股重點2", "text": "內容"}],
  "analysts": [{"author": "學者或機構名", "view": "觀點"}, {"author": "學者或機構名2", "view": "觀點2"}],
  "deep_read": ["【今日盤勢研判】...", "【操作與配置建議】..."],
  "world_headline": "國際新聞總標題（兼顧重要大事與趣聞）",
  "world_news": [
    {"title": "重要國際議題1（附Emoji）", "text": "內容"},
    {"title": "重要國際議題2（附Emoji）", "text": "內容"},
    {"title": "國際趣聞1（附Emoji）", "text": "內容"},
    {"title": "國際趣聞2（附Emoji）", "text": "內容"}
  ],
  "weather": {"summary": "天氣概況", "temp": "最低°C – 最高°C", "humidity": "濕度%", "wind": "風向風速", "uv": "紫外線", "tip": "出門提醒"},
  "feature": {"kicker": "專欄標籤", "title": "專欄標題", "intro": "引言", "items": [{"tag": "標籤", "title": "項目1", "text": "說明", "image_keyword": "aesthetic nail art"}, {"tag": "標籤", "title": "項目2", "text": "說明", "image_keyword": "minimalist perfume"}, {"tag": "標籤", "title": "項目3", "text": "說明", "image_keyword": "watercolor art"}]},
  "editorial": "今日小語內容",
  "sign": "—— 祝好，時安編輯室"
}`;

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        tools: [{ google_search: {} }]
      })
    }
  );

  const data = await res.json();
  if (!res.ok) {
    throw new Error("Gemini API 錯誤: " + JSON.stringify(data));
  }

  let rawText = data.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("") || "";
  rawText = rawText.replace(/^```json\s*/i, "").replace(/```\s*$/i, "").trim();
  const newEntry = JSON.parse(rawText);

  issues.unshift(newEntry);
  fs.writeFileSync("issues.json", JSON.stringify(issues, null, 2), "utf8");
  console.log("成功出刊第 " + nextIssue + " 期！");
})();
