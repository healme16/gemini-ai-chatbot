import 'dotenv/config';
import express from 'express';
import path from 'path';
import cors from 'cors';
import { fileURLToPath } from 'url';
import { GoogleGenerativeAI } from '@google/generative-ai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

const model = genAI.getGenerativeModel({ model: 'models/gemini-2.5-flash' });

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname,'public')));

function extractText(result) {
  try {
    
    if (result?.response?.text) return result.response.text();
    const t =
      result?.response?.candidates?.[0]?.content?.parts?.[0]?.text ??
      result?.candidates?.[0]?.content?.parts?.[0]?.text ??
      result?.response?.candidates?.[0]?.content?.text;
    return t ?? JSON.stringify(result, null, 2);
  } catch (e) {
    return JSON.stringify(result, null, 2);
  }
}

function cleanMarkdown(text) {
  return text
    .replace(/\*\*(.*?)\*\*/g, '$1')  // hapus bold
    .replace(/\*(.*?)\*/g, '$1')      // hapus italic
    .replace(/\n/g, '<br>');          // ganti newline dengan <br>
}


app.post('/api/chat', async (req, res) => {
  try {
    const { messages } = req.body;
    if (!Array.isArray(messages)) throw new Error('Messages must be an array');

    const contents = messages.map((m) => ({
      role: m.role,
      parts: [{ text: m.content }],
    }));

    const result = await model.generateContent({ contents });

    res.json({ result: cleanMarkdown(extractText(result)) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

const PORT = process.env.PORT ?? 5000;
const server = app.listen(PORT, () => {
  console.log(`Berjalan di port ${PORT}`);
});

server.on('error', (err) => {
  console.error('[server error]', err.code, err.message);
});