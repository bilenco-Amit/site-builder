/*import { useState } from "react"

const AiAssistant = () => {

  const [message, setMessage] = useState("")
  const [reply, setReply] = useState("")
  const [loading, setLoading] = useState(false)

  const askAI = async () => {

    if (!message) return

    try {

      setLoading(true)

      const res = await fetch(
        "http://localhost:3000/api/assistant",
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json"
          },

          body: JSON.stringify({
            message
          })
        }
      )

      const data = await res.json()

      setReply(data.reply)

    } catch (error) {

      console.log(error)

    } finally {

      setLoading(false)
    }
  }

  return (

    <div className="min-h-screen bg-black text-white p-10">

      <h1 className="text-5xl font-bold mb-10">
        AI Website Consultant
      </h1>

      <textarea
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        placeholder="Ask AI what type of website is best for your business..."
        className="
        w-full
        h-44
        bg-zinc-900
        rounded-3xl
        p-6
        outline-none
        text-lg
        "
      />

      <button
        onClick={askAI}
        className="
        mt-5
        bg-white
        text-black
        px-8
        py-4
        rounded-2xl
        font-bold
        "
      >
        {loading ? "Thinking..." : "Ask AI"}
      </button>

      <div
        className="
        mt-10
        bg-zinc-900
        p-8
        rounded-3xl
        whitespace-pre-wrap
        leading-8
        "
      >
        {reply}
      </div>

    </div>
  )
}

export default AiAssistant */


import { useState } from "react"
import { Sparkles, Send } from "lucide-react"

const AiAssistant = () => {

  const [message, setMessage] = useState("")
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content:
        "Hi 👋\n\nI’m your AI Website Consultant.\n\nTell me about your business, idea, or project and I’ll help you decide:\n\n• Best website style\n• Best sections\n• Color combinations\n• Modern UI ideas\n• Branding suggestions\n• User experience improvements\n\nThen I’ll create the perfect website prompt for you."
    }
  ])

  const [loading, setLoading] = useState(false)

  const askAI = async () => {

    if (!message.trim()) return

    const userMessage = {
      role: "user",
      content: message
    }

    setMessages((prev: any) => [...prev, userMessage])

    const currentMessage = message

    setMessage("")

    try {

      setLoading(true)

      const res = await fetch(
        "http://localhost:3000/api/assistant",
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json"
          },

          body: JSON.stringify({
            message: currentMessage
          })
        }
      )

      const data = await res.json()

      setMessages((prev: any) => [
        ...prev,
        {
          role: "assistant",
          content: data.reply
        }
      ])

    } catch (error) {

      console.log(error)

    } finally {

      setLoading(false)
    }
  }

  return (

    <div className="relative min-h-screen bg-[#0B0F19] overflow-hidden text-white">

      {/* Blue Glow Background */}
      <div className="absolute top-[-200px] left-[-100px] w-[500px] h-[500px] bg-blue-600/30 rounded-full blur-[140px]" />

      <div className="absolute bottom-[-250px] right-[-100px] w-[500px] h-[500px] bg-cyan-500/20 rounded-full blur-[150px]" />

      {/* Main Container */}
      <div className="relative z-10 flex flex-col h-screen">

        {/* Top Header */}
        <div className="
        border-b
        border-white/10
        backdrop-blur-xl
        bg-white/5
        px-8
        py-5
        ">

          <div className="flex items-center gap-3">

            <div className="
            w-11
            h-11
            rounded-2xl
            bg-gradient-to-br
            from-blue-500
            to-cyan-400
            flex
            items-center
            justify-center
            shadow-lg
            shadow-blue-500/30
            ">

              <Sparkles size={22} />

            </div>

            <div>

              <h1 className="text-2xl font-bold">
                AI Website Consultant
              </h1>

              <p className="text-sm text-white/60">
                
              </p>

            </div>

          </div>

        </div>

        {/* Chat Area */}
        <div className="
        flex-1
        overflow-y-auto
        px-5
        md:px-20
        py-10
        space-y-8
        ">

          {messages.map((msg: any, index) => (

            <div
              key={index}
              className={`
              flex
              ${msg.role === "user"
                ? "justify-end"
                : "justify-start"
              }
              `}
            >

              <div
                className={`
                max-w-[900px]
                rounded-3xl
                px-6
                py-5
                whitespace-pre-wrap
                leading-8
                text-[15px]
                backdrop-blur-xl
                border

                ${msg.role === "user"
                  ? `
                  bg-blue-600
                  border-blue-400/30
                  shadow-lg
                  shadow-blue-500/20
                  `
                  : `
                  bg-white/5
                  border-white/10
                  `
                }
                `}
              >

                {msg.content}

              </div>

            </div>
          ))}

          {loading && (

            <div className="flex justify-start">

              <div className="
              bg-white/5
              border
              border-white/10
              rounded-3xl
              px-6
              py-5
              backdrop-blur-xl
              ">

                AI is thinking...

              </div>

            </div>
          )}

        </div>

        {/* Bottom Input */}
        <div className="
        border-t
        border-white/10
        bg-white/5
        backdrop-blur-xl
        p-5
        ">

          <div className="
          max-w-5xl
          mx-auto
          flex
          items-center
          gap-4
          bg-white/10
          border
          border-white/10
          rounded-3xl
          px-5
          py-4
          backdrop-blur-2xl
          ">

            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Ask anything about your website idea..."
              className="
              flex-1
              bg-transparent
              outline-none
              resize-none
              text-white
              placeholder:text-white/40
              h-14
              "
            />

            <button
              onClick={askAI}
              disabled={loading}
              className="
              w-14
              h-14
              rounded-2xl
              bg-gradient-to-r
              from-blue-500
              to-cyan-400
              flex
              items-center
              justify-center
              hover:scale-105
              transition-all
              duration-300
              shadow-lg
              shadow-blue-500/30
              "
            >

              <Send size={20} />

            </button>

          </div>

        </div>

      </div>

    </div>
  )
}

export default AiAssistant