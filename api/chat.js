
export default async function handler(req, res) {
  // Only allow POST requests
  if (req.method !== "POST") {
    return res.status(405).json({
      error: "Method not allowed"
    });
  }

  // Get your private API key from Vercel
  const apiKey = process.env.KYRUNE_API_KEY;

  if (!apiKey) {
    return res.status(500).json({
      error: "AI service is not configured."
    });
  }

  try {
    const messages = req.body?.messages;

    // Validate conversation messages
    if (
      !Array.isArray(messages) ||
      messages.length === 0 ||
      messages.length > 30
    ) {
      return res.status(400).json({
        error: "Invalid conversation messages."
      });
    }

    const validMessages = messages.map((message) => {
      if (
        !message ||
        !["system", "user", "assistant"].includes(message.role) ||
        typeof message.content !== "string" ||
        message.content.length > 12000
      ) {
        throw new Error("Invalid message format.");
      }

      return {
        role: message.role,
        content: message.content
      };
    });

    // Send the conversation to Kyrune AI
    const response = await fetch(
      "https://kyrune.com/api/v1/chat/completions",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: "kyrune-mini-1.0-free",
          messages: validMessages,
          temperature: 0.85,
          max_tokens: 1200
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error("Kyrune API error:", response.status);

      return res.status(502).json({
        error: "The AI service could not complete your request."
      });
    }

    const reply = data.choices?.[0]?.message?.content;

    if (typeof reply !== "string" || !reply.trim()) {
      return res.status(502).json({
        error: "The AI returned an empty response."
      });
    }

    return res.status(200).json({
      reply: reply,
      content: reply
    });

  } catch (error) {
    console.error("AETHER chat error:", error.message);

    return res.status(500).json({
      error: "Something went wrong while contacting the AI."
    });
  }
}
