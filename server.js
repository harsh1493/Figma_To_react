import express from "express";
import cors from "cors";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3002;

app.use(cors({ origin: "https://amazing-centaur-dbf762.netlify.app" }));
app.use(express.json({ limit: "20mb" }));

app.post("/api/generate", async (req, res) => {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: { message: "GROQ_API_KEY not set in .env" } });
  }

  try {
    const message = req.body.messages[0];
    const content = message.content;
    let text = "";
    let image = null;

    for (const part of content) {
      if (part.type === "text") {
        text = part.text;
      } else if (part.type === "image") {
        image = `data:${part.source.media_type};base64,${part.source.data}`;
      }
    }

    const contentArray = [{ type: "text", text }];
    if (image) {
      contentArray.push({ type: "image_url", image_url: { url: image } });
    }

    const groqBody = {
      model: "meta-llama/llama-4-scout-17b-16e-instruct", // ✓ confirmed in your account
      max_tokens: 8192,                                    // ✓ prevent truncation
      temperature: 0.2,
      messages: [{ role: "user", content: contentArray }],
    };

    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(groqBody),
    });

    const data = await response.json();

    if (response.ok && data.choices?.[0]) {
      const generatedText = data.choices[0].message.content;
      res.json({ content: [{ text: generatedText }] });
    } else {
      res.status(response.status).json(data);
    }
  } catch (err) {
    res.status(500).json({ error: { message: err.message } });
  }
});

app.listen(PORT, () => {
  console.log(`✦ Proxy server running at http://localhost:${PORT}`);
});
