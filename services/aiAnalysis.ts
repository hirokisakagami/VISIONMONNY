import OpenAI from "openai";

interface UserData {
  selectedValues: string[];
  lifeGoals: string;
}

interface MilestoneResult {
  milestones: string[];
}

const OPENROUTER_API_KEY = process.env.EXPO_PUBLIC_OPENROUTER_API_KEY;
const FALLBACK_MILESTONES = [
  "🎯 1年目：お互いの価値観を深く理解し、共通の目標を月1回話し合いで設定する",
  "💰 2-3年目：副業開始と月10万円積立で、結婚資金300万円を貯蓄達成する",
  "🏠 4-5年目：理想の住環境を実現するため、頭金500万円で新居購入を目指す",
  "✈️ 6-7年目：年1回の海外旅行を実現し、世界各地で思い出作りを継続する",
  "👨‍👩‍👧‍👦 8-10年目：家族計画を実行し、子育てと仕事の両立システムを構築する"
];

// 文字数を厳密にカウント（サロゲートペア対応）
function trimToChars(input: string, maxChars: number): string {
  return Array.from(input).slice(0, maxChars).join("");
}

export async function generateMilestones(userData: UserData): Promise<MilestoneResult> {
  if (!OPENROUTER_API_KEY) {
    return { milestones: FALLBACK_MILESTONES };
  }

  try {
    const client = new OpenAI({
      baseURL: "https://openrouter.ai/api/v1",
      apiKey: OPENROUTER_API_KEY,
      dangerouslyAllowBrowser: true,
      defaultHeaders: {
        "HTTP-Referer": "https://localhost:8081",
        "X-Title": "Toway App",
      },
    });

    const valueLabels = {
      family: '家族',
      career: 'キャリア', 
      health: '健康',
      money: 'お金',
      hobby: '趣味',
      travel: '旅行',
      learning: '学習',
      friendship: '友情'
    };

    const selectedValueNames = userData.selectedValues.map(key => valueLabels[key as keyof typeof valueLabels] || key);

    const prompt = `以下の情報から、カップルの詳細な人生設計を作成してください。

【選択した価値観】
${selectedValueNames.join('、')}

【人生の理想・夢】
${userData.lifeGoals || "特に記載なし"}

【要件】
- 10個の詳細な人生設計ステップを作成
- 各ステップは60-100文字程度で非常に具体的に
- 時期、金額、方法、場所、頻度などを想像で補完して詳細化
- 例：「3年後に1000万円貯める」→「副業でWebデザイン月15万円、本業昇進で年収50万円UP、投資信託月8万円積立で3年後に1000万円達成」
- 自由記述の内容を軸にしつつ、実現のための具体的手段・タイミング・金額を想像で詳細追加
- 人間が作ったら何時間もかかる豪華で詳細な人生設計として
- ワクワクする表現で、実行可能な計画として
- 絵文字を1つずつ付ける
- カップルが協力して達成できる内容
- JSON形式で返答: ["🎯 詳細ステップ1", "💰 詳細ステップ2", "🏠 詳細ステップ3", "✈️ 詳細ステップ4", "👨‍👩‍👧‍👦 詳細ステップ5", "🌟 詳細ステップ6", "🎓 詳細ステップ7", "🌍 詳細ステップ8", "💎 詳細ステップ9", "🏆 詳細ステップ10"]`;

    const result = await client.chat.completions.create({
      model: "deepseek/deepseek-chat",
      messages: [
        { role: "system", content: "カップルの詳細な人生設計を10個、JSON配列形式で作成してください。具体的な時期、金額、方法、場所、頻度を想像で補完し、人間が作ったら何時間もかかる豪華で詳細な計画にしてください。" },
        { role: "user", content: prompt },
      ],
      temperature: 0.7,
      max_tokens: 1200,
    });

    const raw = result.choices[0]?.message?.content?.trim();
    
    // Remove markdown code block delimiters if present
    const cleanedResponse = raw?.replace(/```json\s*|\s*```/g, '').trim();
    
    try {
      const parsed = JSON.parse(cleanedResponse || '[]');
      if (Array.isArray(parsed) && parsed.length === 10) {
        return { milestones: parsed };
      }
    } catch (parseError) {
      console.error("JSON解析エラー:", parseError);
    }
    
    return { milestones: FALLBACK_MILESTONES };

  } catch (error) {
    console.error("AIマイルストーン生成エラー:", error);
    return { milestones: FALLBACK_MILESTONES };
  }
}