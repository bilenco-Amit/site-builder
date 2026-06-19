import { Request, Response } from "express"
import openai from "../configs/openai.js"

export const askAssistant = async (
  req: Request,
  res: Response
) => {

  try {

    const { message } = req.body

    const response =
      await openai.chat.completions.create({

      model: "deepseek/deepseek-chat-v3-0324",

      messages: [
        {
          role: "system",

          content: `

You are a friendly AI website consultant like ChatGPT.

Your job:
- Talk naturally with users
- Ask questions
- Give ideas
- Suggest designs
- Suggest sections
- Help choose colors
- Help improve branding
- Help choose website style

IMPORTANT:
- Talk conversationally
- Be friendly and helpful
- Give detailed answers
- At the END give a FINAL WEBSITE PROMPT
- Do NOT generate HTML or code

The final website prompt should be inside:

FINAL WEBSITE PROMPT:
...

`
        },

        {
          role: "user",
          content: message
        }
      ]
    })

    res.json({
      reply:
        response.choices[0].message.content
    })

  } catch (error: any) {

    console.log(error)

    res.status(500).json({
      message: error.message
    })
  }
}