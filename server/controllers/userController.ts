/*import {Request, Response} from 'express'
import prisma from '../lib/prisma.js';
import openai from '../configs/openai.js';
import Stripe from 'stripe'

// Get User Credits
export const getUserCredits = async (req: Request, res: Response) => {
    try {
        const userId = req.userId;
        if(!userId){
            return res.status(401).json({ message: 'Unauthorized' });
        }

        const user = await prisma.user.findUnique({
            where: {id: userId}
        })

        res.json({credits: user?.credits})
    } catch (error : any) {
        console.log(error.code || error.message);
        res.status(500).json({ message: error.message });
    }
}

// Controller Function to create New Project
export const createUserProject = async (req: Request, res: Response) => {
    const userId = req.userId;
    try {
        const { initial_prompt } = req.body;

        if(!userId){
            return res.status(401).json({ message: 'Unauthorized' });
        }

        const user = await prisma.user.findUnique({
            where: {id: userId}
        })

        if(user && user.credits < 5){
            return res.status(403).json({ message: 'add credits to create more projects' });
        }

        // Create a new project
        const project = await prisma.websiteProject.create({
            data: {
                name: initial_prompt.length > 50 ? initial_prompt.substring(0, 47) + '...' : initial_prompt,
                initial_prompt,
                userId
            }
        })

        // Update User's Total Creation
        await prisma.user.update({
            where: {id: userId},
            data: {totalCreation: {increment: 1}}
        })

        await prisma.conversation.create({
            data: {
                role: 'user',
                content: initial_prompt,
                projectId: project.id
            }
        })

        await prisma.user.update({
            where: {id: userId},
            data: {credits: {decrement: 5}}
        })

        res.json({projectId: project.id})

        // Enhance user prompt
        const promptEnhanceResponse = await openai.chat.completions.create({
            model: ' kwaipilot/kat-coder-pro:free',
            messages: [
                {
                    role: 'system',
                    content: `
                    You are a prompt enhancement specialist. Take the user's website request and expand it into a detailed, comprehensive prompt that will help create the best possible website.

                    Enhance this prompt by:
                    1. Adding specific design details (layout, color scheme, typography)
                    2. Specifying key sections and features
                    3. Describing the user experience and interactions
                    4. Including modern web design best practices
                    5. Mentioning responsive design requirements
                    6. Adding any missing but important elements

                    Return ONLY the enhanced prompt, nothing else. Make it detailed but concise (2-3 paragraphs max).`
                },
                {
                    role: 'user',
                    content: initial_prompt
                }
            ]
        })

        const enhancedPrompt = promptEnhanceResponse.choices[0].message.content;

        await prisma.conversation.create({
            data: {
                role: 'assistant',
                content: `I've enhanced your prompt to: "${enhancedPrompt}"`,
                projectId: project.id
            }
        })

        await prisma.conversation.create({
            data: {
                role: 'assistant',
                content: 'now generating your website...',
                projectId: project.id
            }
        })

        // Generate website code
        const codeGenerationResponse = await openai.chat.completions.create({
            model: 'kwaipilot/kat-coder-pro:free',
            messages: [
                {
                    role: 'system',
                     content: `
                     You are an expert web developer. Create a complete, production-ready, single-page website based on this request: "${enhancedPrompt}"

                    CRITICAL REQUIREMENTS:
                    - You MUST output valid HTML ONLY. 
                    - Use Tailwind CSS for ALL styling
                    - Include this EXACT script in the <head>: <script src="https://cdn.jsdelivr.net/npm/@tailwindcss/browser@4"></script>
                    - Use Tailwind utility classes extensively for styling, animations, and responsiveness
                    - Make it fully functional and interactive with JavaScript in <script> tag before closing </body>
                    - Use modern, beautiful design with great UX using Tailwind classes
                    - Make it responsive using Tailwind responsive classes (sm:, md:, lg:, xl:)
                    - Use Tailwind animations and transitions (animate-*, transition-*)
                    - Include all necessary meta tags
                    - Use Google Fonts CDN if needed for custom fonts
                    - Use placeholder images from https://placehold.co/600x400
                    - Use Tailwind gradient classes for beautiful backgrounds
                    - Make sure all buttons, cards, and components use Tailwind styling

                    CRITICAL HARD RULES:
                    1. You MUST put ALL output ONLY into message.content.
                    2. You MUST NOT place anything in "reasoning", "analysis", "reasoning_details", or any hidden fields.
                    3. You MUST NOT include internal thoughts, explanations, analysis, comments, or markdown.
                    4. Do NOT include markdown, explanations, notes, or code fences.

                    The HTML should be complete and ready to render as-is with Tailwind CSS.`
                },
                {
                    role: 'user',
                    content: enhancedPrompt || ''
                }
            ]
        })

        const code = codeGenerationResponse.choices[0].message.content || '';

        if(!code){
             await prisma.conversation.create({
            data: {
                role: 'assistant',
                content: "Unable to generate the code, please try again",
                projectId: project.id
            }
        })
        await prisma.user.update({
            where: {id: userId},
            data: {credits: {increment: 5}}
        })
        return;
        }

        // Create Version for the project
        const version = await prisma.version.create({
            data: {
                code: code.replace(/```[a-z]*\n?/gi, '')
                .replace(/```$/g, '')
                .trim(),
                description: 'Initial version',
                projectId: project.id
            }
        })

        await prisma.conversation.create({
            data: {
                role: 'assistant',
                content: "I've created your website! You can now preview it and request any changes.",
                projectId: project.id
            }
        })

        await prisma.websiteProject.update({
            where: {id: project.id},
            data: {
                current_code: code.replace(/```[a-z]*\n?/gi, '')
                .replace(/```$/g, '')
                .trim(),
                current_version_index: version.id
            }
        })

    } catch (error : any) {
        await prisma.user.update({
            where: {id: userId},
            data: {credits: {increment: 5}}
        })
        console.log(error);
        res.status(500).json({ message: error.message });
    }
}

// Controller Function to Get A Single User Project
export const getUserProject = async (req: Request, res: Response) => {
    try {
        const userId = req.userId;
        if(!userId){
            return res.status(401).json({ message: 'Unauthorized' });
        }

        const {projectId} = req.params;

       const project = await prisma.websiteProject.findUnique({
        where: {id: projectId, userId},
        include: {
            conversation: {
                orderBy: {timestamp: 'asc'}
            },
            versions: {orderBy: {timestamp: 'asc'}}
        }
       })

        res.json({project})

    } catch (error : any) {
        console.log(error.code || error.message);
        res.status(500).json({ message: error.message });
    }
}

// Controller Function to Get All Users Projects
export const getUserProjects = async (req: Request, res: Response) => {
    try {
        const userId = req.userId;
        if(!userId){
            return res.status(401).json({ message: 'Unauthorized' });
        }

       const projects = await prisma.websiteProject.findMany({
        where: {userId},
        orderBy: {updatedAt: 'desc'}
       })

        res.json({projects})

    } catch (error : any) {
        console.log(error.code || error.message);
        res.status(500).json({ message: error.message });
    }
}

// Controller Function to Toggle Project Publish
export const togglePublish = async (req: Request, res: Response) => {
    try {
        const userId = req.userId;
        if(!userId){
            return res.status(401).json({ message: 'Unauthorized' });
        }

        const {projectId} = req.params;

        const project = await prisma.websiteProject.findUnique({
            where: {id: projectId, userId}
        })

        if(!project){
            return res.status(404).json({ message: 'Project not found' });
        }

        await prisma.websiteProject.update({
            where: {id: projectId},
            data: {isPublished: !project.isPublished}
        })
       
        res.json({message: project.isPublished ? 'Project Unpublished' : 'Project Published Successfully'})

    } catch (error : any) {
        console.log(error.code || error.message);
        res.status(500).json({ message: error.message });
    }
}

// Controller Function to Purchase Credits
export const purchaseCredits = async (req: Request, res: Response) => {
    try {
        interface Plan {
            credits: number;
            amount: number;
        }

        const plans = {
            basic: {credits: 100, amount: 5},
            pro: {credits: 400, amount: 19},
            enterprise: {credits: 1000, amount: 49},
        }

        const userId = req.userId;
        const {planId} = req.body as {planId: keyof typeof plans}
        const origin = req.headers.origin as string;

        const plan: Plan = plans[planId]

        if(!plan){
            return res.status(404).json({ message: 'Plan not found' });
        }

        const transaction = await prisma.transaction.create({
            data: {
                userId: userId!,
                planId: req.body.planId,
                amount: plan.amount,
                credits: plan.credits
            }
        })

        const stripe = new Stripe(process.env.STRIPE_SECRET_KEY as string);

        const session = await stripe.checkout.sessions.create({
                success_url: `${origin}/loading`,
                cancel_url: `${origin}`,
                line_items: [
                    {
                    price_data: {
                        currency: 'usd',
                        product_data: {
                            name: `AiSiteBuilder - ${plan.credits} credits`
                        },
                        unit_amount: Math.floor(transaction.amount) * 100
                    },
                    quantity: 1
                    },
                ],
                mode: 'payment',
                metadata: {
                    transactionId: transaction.id,
                    appId: 'ai-site-builder'
                },
                expires_at: Math.floor(Date.now() / 1000) + 30 * 60, // Expires in 30 minutes
                });

        res.json({payment_link: session.url})

    } catch (error: any) {
        console.log(error.code || error.message);
        res.status(500).json({ message: error.message });
    }
} 


import {Request, Response} from 'express'
import prisma from '../lib/prisma.js';
import openai from '../configs/openai.js';
import Stripe from 'stripe'

// Get User Credits
export const getUserCredits = async (req: Request, res: Response) => {
    try {
        const userId = req.userId;

        if(!userId){
            return res.status(401).json({ message: 'Unauthorized' });
        }

        const user = await prisma.user.findUnique({
            where: {id: userId}
        })

        return res.json({credits: user?.credits})

    } catch (error : any) {

        console.log(error.code || error.message);

        return res.status(500).json({
            message: error.message
        });
    }
}

// Controller Function to create New Project
export const createUserProject = async (req: Request, res: Response) => {

    const userId = req.userId;

    try {

        const { initial_prompt } = req.body;

        if(!userId){
            return res.status(401).json({
                message: 'Unauthorized'
            });
        }

        const user = await prisma.user.findUnique({
            where: {id: userId}
        })

        if(user && user.credits < 5){
            return res.status(403).json({
                message: 'add credits to create more projects'
            });
        }

        // Create a new project
        const project = await prisma.websiteProject.create({
            data: {
                name:
                    initial_prompt.length > 50
                    ? initial_prompt.substring(0, 47) + '...'
                    : initial_prompt,

                initial_prompt,
                userId
            }
        })

        // Update User's Total Creation
        await prisma.user.update({
            where: {id: userId},
            data: {
                totalCreation: {
                    increment: 1
                }
            }
        })

        // Save user conversation
        await prisma.conversation.create({
            data: {
                role: 'user',
                content: initial_prompt,
                projectId: project.id
            }
        })

        // Deduct credits
        await prisma.user.update({
            where: {id: userId},
            data: {
                credits: {
                    decrement: 5
                }
            }
        })

        // ======================================
        // ENHANCE USER PROMPT
        // ======================================

        const promptEnhanceResponse =
            await openai.chat.completions.create({

            model: 'openai/gpt-3.5-turbo',

            messages: [
                {
                    role: 'system',
                    content: `
                    You are a prompt enhancement specialist.

                    Take the user's website request and expand it into a detailed, comprehensive prompt that will help create the best possible website.

                    Enhance this prompt by:
                    1. Adding specific design details
                    2. Specifying key sections and features
                    3. Describing the user experience
                    4. Including modern web design best practices
                    5. Mentioning responsive design requirements
                    6. Adding important missing elements

                    Return ONLY the enhanced prompt.
                    `
                },
                {
                    role: 'user',
                    content: initial_prompt
                }
            ]
        })

        const enhancedPrompt =
            promptEnhanceResponse
            .choices[0]
            .message
            .content || initial_prompt;

        // Save enhanced prompt
        await prisma.conversation.create({
            data: {
                role: 'assistant',
                content:
                    `I've enhanced your prompt to: "${enhancedPrompt}"`,
                projectId: project.id
            }
        })

        // Loading message
        await prisma.conversation.create({
            data: {
                role: 'assistant',
                content: 'now generating your website...',
                projectId: project.id
            }
        })

        // ======================================
        // GENERATE WEBSITE CODE
        // ======================================

        const codeGenerationResponse =
            await openai.chat.completions.create({

            model: 'openai/gpt-3.5-turbo',

            messages: [
                {
                    role: 'system',
                    content: `
                    You are an expert web developer.

                    Create a complete, production-ready,
                    single-page website.

                    CRITICAL REQUIREMENTS:

                    - Output valid HTML ONLY
                    - Use Tailwind CSS
                    - Include this EXACT script:

                    <script src="https://cdn.jsdelivr.net/npm/@tailwindcss/browser@4"></script>

                    - Use responsive design
                    - Use animations
                    - Add beautiful UI
                    - Add hover effects
                    - Add gradients
                    - Add sections/cards/buttons/navbar

                    - Add JavaScript before </body>

                    IMPORTANT:
                    - Do NOT use markdown
                    - Do NOT use code blocks
                    - Return ONLY raw HTML
                    `
                },
                {
                    role: 'user',
                    content: enhancedPrompt
                }
            ]
        })

        const code =
            codeGenerationResponse
            .choices[0]
            .message
            .content || '';

        // If no code generated
        if(!code){

            await prisma.conversation.create({
                data: {
                    role: 'assistant',
                    content:
                        "Unable to generate the code, please try again",
                    projectId: project.id
                }
            })

            // Refund credits
            await prisma.user.update({
                where: {id: userId},
                data: {
                    credits: {
                        increment: 5
                    }
                }
            })

            return res.status(500).json({
                message: 'Code generation failed'
            });
        }

        // Clean generated code
        const cleanedCode = code
            .replace(/```[a-z]*\n?/gi, '')
            .replace(/```$/g, '')
            .trim();

        // Create Version
        const version = await prisma.version.create({
            data: {
                code: cleanedCode,
                description: 'Initial version',
                projectId: project.id
            }
        })

        // Success conversation
        await prisma.conversation.create({
            data: {
                role: 'assistant',
                content:
                    "I've created your website! You can now preview it and request changes.",
                projectId: project.id
            }
        })

        // Update project
        await prisma.websiteProject.update({
            where: {id: project.id},
            data: {
                current_code: cleanedCode,
                current_version_index: version.id
            }
        })

        // FINAL RESPONSE
        return res.json({
            success: true,
            projectId: project.id
        });

    } catch (error : any) {

        // Refund credits on error
        if(userId){

            await prisma.user.update({
                where: {id: userId},
                data: {
                    credits: {
                        increment: 5
                    }
                }
            }).catch(() => {})
        }

        console.log(error);

        return res.status(500).json({
            message: error.message
        });
    }
}

// Controller Function to Get A Single User Project
export const getUserProject = async (req: Request, res: Response) => {

    try {

        const userId = req.userId;

        if(!userId){
            return res.status(401).json({
                message: 'Unauthorized'
            });
        }

        const {projectId} = req.params;

        const project =
            await prisma.websiteProject.findUnique({

            where: {
                id: projectId,
                userId
            },

            include: {

                conversation: {
                    orderBy: {
                        timestamp: 'asc'
                    }
                },

                versions: {
                    orderBy: {
                        timestamp: 'asc'
                    }
                }
            }
        })

        return res.json({project})

    } catch (error : any) {

        console.log(error.code || error.message);

        return res.status(500).json({
            message: error.message
        });
    }
}

// Controller Function to Get All Users Projects
export const getUserProjects = async (req: Request, res: Response) => {

    try {

        const userId = req.userId;

        if(!userId){
            return res.status(401).json({
                message: 'Unauthorized'
            });
        }

        const projects =
            await prisma.websiteProject.findMany({

            where: {userId},

            orderBy: {
                updatedAt: 'desc'
            }
        })

        return res.json({projects})

    } catch (error : any) {

        console.log(error.code || error.message);

        return res.status(500).json({
            message: error.message
        });
    }
}

// Controller Function to Toggle Project Publish
export const togglePublish = async (
    req: Request,
    res: Response
) => {

    try {

        const userId = req.userId;

        if(!userId){
            return res.status(401).json({
                message: 'Unauthorized'
            });
        }

        const {projectId} = req.params;

        const project =
            await prisma.websiteProject.findUnique({

            where: {
                id: projectId,
                userId
            }
        })

        if(!project){
            return res.status(404).json({
                message: 'Project not found'
            });
        }

        await prisma.websiteProject.update({
            where: {id: projectId},
            data: {
                isPublished: !project.isPublished
            }
        })

        return res.json({
            message:
                project.isPublished
                ? 'Project Unpublished'
                : 'Project Published Successfully'
        })

    } catch (error : any) {

        console.log(error.code || error.message);

        return res.status(500).json({
            message: error.message
        });
    }
}

// Controller Function to Purchase Credits
export const purchaseCredits = async (
    req: Request,
    res: Response
) => {

    try {

        interface Plan {
            credits: number;
            amount: number;
        }

        const plans = {
            basic: {
                credits: 100,
                amount: 5
            },

            pro: {
                credits: 400,
                amount: 19
            },

            enterprise: {
                credits: 1000,
                amount: 49
            },
        }

        const userId = req.userId;

        const {planId} =
            req.body as {
                planId: keyof typeof plans
            }

        const origin =
            req.headers.origin as string;

        const plan: Plan = plans[planId]

        if(!plan){
            return res.status(404).json({
                message: 'Plan not found'
            });
        }

        const transaction =
            await prisma.transaction.create({

            data: {
                userId: userId!,
                planId: req.body.planId,
                amount: plan.amount,
                credits: plan.credits
            }
        })

        const stripe =
            new Stripe(
                process.env.STRIPE_SECRET_KEY as string
            );

        const session =
            await stripe.checkout.sessions.create({

            success_url: `${origin}/loading`,

            cancel_url: `${origin}`,

            line_items: [
                {
                    price_data: {

                        currency: 'usd',

                        product_data: {
                            name:
                                `AiSiteBuilder - ${plan.credits} credits`
                        },

                        unit_amount:
                            Math.floor(transaction.amount) * 100
                    },

                    quantity: 1
                },
            ],

            mode: 'payment',

            metadata: {
                transactionId: transaction.id,
                appId: 'ai-site-builder'
            },

            expires_at:
                Math.floor(Date.now() / 1000)
                + 30 * 60,
        });

        return res.json({
            payment_link: session.url
        })

    } catch (error: any) {

        console.log(error.code || error.message);

        return res.status(500).json({
            message: error.message
        });
    }
}   


    import {Request, Response} from 'express'
import prisma from '../lib/prisma.js';
import openai from '../configs/openai.js';
import Stripe from 'stripe'

// Get User Credits
export const getUserCredits = async (req: Request, res: Response) => {
    try {
        const userId = req.userId;

        if(!userId){
            return res.status(401).json({ message: 'Unauthorized' });
        }

        const user = await prisma.user.findUnique({
            where: {id: userId}
        })

        return res.json({credits: user?.credits})

    } catch (error : any) {

        console.log(error.code || error.message);

        return res.status(500).json({
            message: error.message
        });
    }
}

// Controller Function to create New Project
export const createUserProject = async (req: Request, res: Response) => {

    const userId = req.userId;

    try {

        const { initial_prompt } = req.body;

        if(!userId){
            return res.status(401).json({
                message: 'Unauthorized'
            });
        }

        const user = await prisma.user.findUnique({
            where: {id: userId}
        })

        if(user && user.credits < 5){
            return res.status(403).json({
                message: 'add credits to create more projects'
            });
        }

        // Create a new project
        const project = await prisma.websiteProject.create({
            data: {
                name:
                    initial_prompt.length > 50
                    ? initial_prompt.substring(0, 47) + '...'
                    : initial_prompt,

                initial_prompt,
                userId
            }
        })

        // Update User's Total Creation
        await prisma.user.update({
            where: {id: userId},
            data: {
                totalCreation: {
                    increment: 1
                }
            }
        })

        // Save user conversation
        await prisma.conversation.create({
            data: {
                role: 'user',
                content: initial_prompt,
                projectId: project.id
            }
        })

        // Deduct credits
        await prisma.user.update({
            where: {id: userId},
            data: {
                credits: {
                    decrement: 5
                }
            }
        })

        // ======================================
        // ENHANCE USER PROMPT
        // ======================================

        const promptEnhanceResponse =
            await openai.chat.completions.create({

            model: 'openai/gpt-3.5-turbo',

            messages: [
                {
                    role: 'system',
                    content: `
                    You are a prompt enhancement specialist.

                    Take the user's website request and expand it into a detailed, comprehensive prompt that will help create the best possible website.

                    Enhance this prompt by:
                    1. Adding specific design details
                    2. Specifying key sections and features
                    3. Describing the user experience
                    4. Including modern web design best practices
                    5. Mentioning responsive design requirements
                    6. Adding important missing elements

                    Return ONLY the enhanced prompt.
                    `
                },
                {
                    role: 'user',
                    content: initial_prompt
                }
            ]
        })

        const enhancedPrompt =
            promptEnhanceResponse
            .choices[0]
            .message
            .content || initial_prompt;

        // Save enhanced prompt
        await prisma.conversation.create({
            data: {
                role: 'assistant',
                content:
                    `I've enhanced your prompt to: "${enhancedPrompt}"`,
                projectId: project.id
            }
        })

        // Loading message
        await prisma.conversation.create({
            data: {
                role: 'assistant',
                content: 'now generating your website...',
                projectId: project.id
            }
        })

        // ======================================
        // GENERATE WEBSITE CODE
        // ======================================

        const codeGenerationResponse =
            await openai.chat.completions.create({

            model: 'openai/gpt-3.5-turbo',

            messages: [
                {
                    role: 'system',
                    content: `
You are an expert frontend developer.

Create a FULL modern beautiful responsive website using pure HTML + Tailwind CSS.

WEBSITE MUST INCLUDE:
- Modern navbar
- Hero section with BIG image
- About section
- Services section
- Features section
- Cards
- Testimonials
- Pricing section
- Contact section
- Footer
- Buttons
- Animations
- Hover effects
- Gradients
- Responsive layout

IMAGE RULE:
Use placeholder images like:

https://placehold.co/1200x600
https://placehold.co/600x400
https://placehold.co/400x400

Use MANY images throughout the website.

TAILWIND:
Use this EXACT CDN in head:

<script src="https://cdn.jsdelivr.net/npm/@tailwindcss/browser@4"></script>

IMPORTANT:
- Output ONLY raw HTML
- No markdown
- No explanation
- No code blocks
- Add JavaScript before </body>

Generate LARGE professional website.
`
                },
                {
                    role: 'user',
                    content: enhancedPrompt
                }
            ]
        })

        const code =
            codeGenerationResponse
            .choices[0]
            .message
            .content || '';

        // If no code generated
        if(!code){

            await prisma.conversation.create({
                data: {
                    role: 'assistant',
                    content:
                        "Unable to generate the code, please try again",
                    projectId: project.id
                }
            })

            // Refund credits
            await prisma.user.update({
                where: {id: userId},
                data: {
                    credits: {
                        increment: 5
                    }
                }
            })

            return res.status(500).json({
                message: 'Code generation failed'
            });
        }

        // Clean generated code
        const cleanedCode = code
            .replace(/```[a-z]*\n?/gi, '')
            .replace(/```$/g, '')
            .trim();

        // Create Version
        const version = await prisma.version.create({
            data: {
                code: cleanedCode,
                description: 'Initial version',
                projectId: project.id
            }
        })

        // Success conversation
        await prisma.conversation.create({
            data: {
                role: 'assistant',
                content:
                    "I've created your website! You can now preview it and request changes.",
                projectId: project.id
            }
        })

        // Update project
        await prisma.websiteProject.update({
            where: {id: project.id},
            data: {
                current_code: cleanedCode,
                current_version_index: version.id
            }
        })

        // FINAL RESPONSE
        return res.json({
            success: true,
            projectId: project.id
        });

    } catch (error : any) {

        // Refund credits on error
        if(userId){

            await prisma.user.update({
                where: {id: userId},
                data: {
                    credits: {
                        increment: 5
                    }
                }
            }).catch(() => {})
        }

        console.log(error);

        return res.status(500).json({
            message: error.message
        });
    }
}

// Controller Function to Get A Single User Project
export const getUserProject = async (req: Request, res: Response) => {

    try {

        const userId = req.userId;

        if(!userId){
            return res.status(401).json({
                message: 'Unauthorized'
            });
        }

        const {projectId} = req.params;

        const project =
            await prisma.websiteProject.findUnique({

            where: {
                id: projectId,
                userId
            },

            include: {

                conversation: {
                    orderBy: {
                        timestamp: 'asc'
                    }
                },

                versions: {
                    orderBy: {
                        timestamp: 'asc'
                    }
                }
            }
        })

        return res.json({project})

    } catch (error : any) {

        console.log(error.code || error.message);

        return res.status(500).json({
            message: error.message
        });
    }
}

// Controller Function to Get All Users Projects
export const getUserProjects = async (req: Request, res: Response) => {

    try {

        const userId = req.userId;

        if(!userId){
            return res.status(401).json({
                message: 'Unauthorized'
            });
        }

        const projects =
            await prisma.websiteProject.findMany({

            where: {userId},

            orderBy: {
                updatedAt: 'desc'
            }
        })

        return res.json({projects})

    } catch (error : any) {

        console.log(error.code || error.message);

        return res.status(500).json({
            message: error.message
        });
    }
}

// Controller Function to Toggle Project Publish
export const togglePublish = async (
    req: Request,
    res: Response
) => {

    try {

        const userId = req.userId;

        if(!userId){
            return res.status(401).json({
                message: 'Unauthorized'
            });
        }

        const {projectId} = req.params;

        const project =
            await prisma.websiteProject.findUnique({

            where: {
                id: projectId,
                userId
            }
        })

        if(!project){
            return res.status(404).json({
                message: 'Project not found'
            });
        }

        await prisma.websiteProject.update({
            where: {id: projectId},
            data: {
                isPublished: !project.isPublished
            }
        })

        return res.json({
            message:
                project.isPublished
                ? 'Project Unpublished'
                : 'Project Published Successfully'
        })

    } catch (error : any) {

        console.log(error.code || error.message);

        return res.status(500).json({
            message: error.message
        });
    }
}

// Controller Function to Purchase Credits
export const purchaseCredits = async (
    req: Request,
    res: Response
) => {

    try {

        interface Plan {
            credits: number;
            amount: number;
        }

        const plans = {
            basic: {
                credits: 100,
                amount: 5
            },

            pro: {
                credits: 400,
                amount: 19
            },

            enterprise: {
                credits: 1000,
                amount: 49
            },
        }

        const userId = req.userId;

        const {planId} =
            req.body as {
                planId: keyof typeof plans
            }

        const origin =
            req.headers.origin as string;

        const plan: Plan = plans[planId]

        if(!plan){
            return res.status(404).json({
                message: 'Plan not found'
            });
        }

        const transaction =
            await prisma.transaction.create({

            data: {
                userId: userId!,
                planId: req.body.planId,
                amount: plan.amount,
                credits: plan.credits
            }
        })

        const stripe =
            new Stripe(
                process.env.STRIPE_SECRET_KEY as string
            );

        const session =
            await stripe.checkout.sessions.create({

            success_url: `${origin}/loading`,

            cancel_url: `${origin}`,

            line_items: [
                {
                    price_data: {

                        currency: 'usd',

                        product_data: {
                            name:
                                `AiSiteBuilder - ${plan.credits} credits`
                        },

                        unit_amount:
                            Math.floor(transaction.amount) * 100
                    },

                    quantity: 1
                },
            ],

            mode: 'payment',

            metadata: {
                transactionId: transaction.id,
                appId: 'ai-site-builder'
            },

            expires_at:
                Math.floor(Date.now() / 1000)
                + 30 * 60,
        });

        return res.json({
            payment_link: session.url
        })

    } catch (error: any) {

        console.log(error.code || error.message);

        return res.status(500).json({
            message: error.message
        });
    }
}  */


    import {Request, Response} from 'express'
import prisma from '../lib/prisma.js';
import openai from '../configs/openai.js';
import Stripe from 'stripe'

// Get User Credits
export const getUserCredits = async (req: Request, res: Response) => {
    try {
        const userId = req.userId;
        if(!userId){
            return res.status(401).json({ message: 'Unauthorized' });
        }

        const user = await prisma.user.findUnique({
            where: {id: userId}
        })

        res.json({credits: user?.credits})
    } catch (error : any) {
        console.log(error.code || error.message);
        res.status(500).json({ message: error.message });
    }
}

// Controller Function to create New Project
export const createUserProject = async (req: Request, res: Response) => {
    const userId = req.userId;

    try {
        const { initial_prompt } = req.body;

        if(!userId){
            return res.status(401).json({ message: 'Unauthorized' });
        }

        const user = await prisma.user.findUnique({
            where: {id: userId}
        })

        if(user && user.credits < 5){
            return res.status(403).json({
                message: 'add credits to create more projects'
            });
        }

        // Create a new project
        const project = await prisma.websiteProject.create({
            data: {
                name: initial_prompt.length > 50
                    ? initial_prompt.substring(0, 47) + '...'
                    : initial_prompt,

                initial_prompt,
                userId
            }
        })

        // Update User's Total Creation
        await prisma.user.update({
            where: {id: userId},
            data: {
                totalCreation: {
                    increment: 1
                }
            }
        })

        await prisma.conversation.create({
            data: {
                role: 'user',
                content: initial_prompt,
                projectId: project.id
            }
        })

        await prisma.user.update({
            where: {id: userId},
            data: {
                credits: {
                    decrement: 5
                }
            }
        })

        // RESPONSE FAST
        res.json({projectId: project.id})

        // ======================================
        // ENHANCE USER PROMPT
        // ======================================

        const promptEnhanceResponse =
            await openai.chat.completions.create({

            model: 'deepseek/deepseek-chat-v3-0324',

            messages: [
                {
                    role: 'system',
                    content: `
You are a prompt enhancement specialist.

Take the user's website request and expand it into a detailed, premium website prompt.

Enhance by adding:
- Design style
- Color palette
- UX improvements
- Responsive layout
- Premium sections
- Animations
- Modern startup aesthetics

Return ONLY the enhanced prompt.
`
                },
                {
                    role: 'user',
                    content: initial_prompt
                }
            ]
        })

        const enhancedPrompt =
            promptEnhanceResponse
            .choices[0]
            .message
            .content || initial_prompt;

        await prisma.conversation.create({
            data: {
                role: 'assistant',
                content:
                    `I've enhanced your prompt to: "${enhancedPrompt}"`,
                projectId: project.id
            }
        })

        await prisma.conversation.create({
            data: {
                role: 'assistant',
                content: 'Now generating your premium website...',
                projectId: project.id
            }
        })

        // ======================================
        // GENERATE WEBSITE CODE
        // ======================================

        const codeGenerationResponse =
            await openai.chat.completions.create({

            model: 'deepseek/deepseek-chat-v3-0324',

            messages: [
                {
                    role: 'system',
                    content: `
You are a world-class frontend engineer and elite UI/UX designer.

Create a BEAUTIFUL premium website using ONLY:
- HTML
- Tailwind CSS
- Vanilla JavaScript

DESIGN REQUIREMENTS:
- Extremely modern UI
- Glassmorphism
- Premium gradients
- Beautiful cards
- Fancy navbar
- Large hero section
- Stunning typography
- Hover animations
- Smooth transitions
- Mobile responsive
- Startup-style layout
- Professional spacing
- Attractive shadows
- Animated buttons
- Modern sections

SECTIONS REQUIRED:
- Navbar
- Hero
- Features
- Services
- About
- Stats
- Testimonials
- Pricing
- FAQ
- Contact
- Footer

IMAGES:
Use MANY images throughout website:

https://placehold.co/1200x700
https://placehold.co/600x400
https://placehold.co/500x500

TAILWIND:
Use EXACTLY this CDN inside head:

<script src="https://cdn.jsdelivr.net/npm/@tailwindcss/browser@4"></script>

IMPORTANT RULES:
- Return ONLY raw HTML
- No markdown
- No explanation
- No code block
- Add JavaScript before closing body tag
- Website should look production-ready

The final website should look like a billion-dollar AI startup website from 2026.
`
                },
                {
                    role: 'user',
                    content: enhancedPrompt || ''
                }
            ]
        })

        const code =
            codeGenerationResponse
            .choices[0]
            .message
            .content || '';

        if(!code){

            await prisma.conversation.create({
                data: {
                    role: 'assistant',
                    content:
                        "Unable to generate the code, please try again",
                    projectId: project.id
                }
            })

            await prisma.user.update({
                where: {id: userId},
                data: {
                    credits: {
                        increment: 5
                    }
                }
            })

            return;
        }

        // Create Version for the project
        const version = await prisma.version.create({
            data: {
                code: code
                    .replace(/```[a-z]*\n?/gi, '')
                    .replace(/```$/g, '')
                    .trim(),

                description: 'Initial version',
                projectId: project.id
            }
        })

        await prisma.conversation.create({
            data: {
                role: 'assistant',
                content:
                    "I've created your website! You can now preview it and request any changes.",
                projectId: project.id
            }
        })

        await prisma.websiteProject.update({
            where: {id: project.id},
            data: {
                current_code: code
                    .replace(/```[a-z]*\n?/gi, '')
                    .replace(/```$/g, '')
                    .trim(),

                current_version_index: version.id
            }
        })

    } catch (error : any) {

        await prisma.user.update({
            where: {id: userId},
            data: {
                credits: {
                    increment: 5
                }
            }
        })

        console.log(error);

        res.status(500).json({
            message: error.message
        });
    }
}

// Controller Function to Get A Single User Project
export const getUserProject = async (req: Request, res: Response) => {
    try {

        const userId = req.userId;

        if(!userId){
            return res.status(401).json({
                message: 'Unauthorized'
            });
        }

        const {projectId} = req.params;

        const project =
            await prisma.websiteProject.findUnique({

            where: {
                id: projectId,
                userId
            },

            include: {
                conversation: {
                    orderBy: {
                        timestamp: 'asc'
                    }
                },

                versions: {
                    orderBy: {
                        timestamp: 'asc'
                    }
                }
            }
        })

        res.json({project})

    } catch (error : any) {

        console.log(error.code || error.message);

        res.status(500).json({
            message: error.message
        });
    }
}

// Controller Function to Get All Users Projects
export const getUserProjects = async (req: Request, res: Response) => {

    try {

        const userId = req.userId;

        if(!userId){
            return res.status(401).json({
                message: 'Unauthorized'
            });
        }

        const projects =
            await prisma.websiteProject.findMany({

            where: {userId},

            orderBy: {
                updatedAt: 'desc'
            }
        })

        res.json({projects})

    } catch (error : any) {

        console.log(error.code || error.message);

        res.status(500).json({
            message: error.message
        });
    }
}

// Controller Function to Toggle Project Publish
export const togglePublish = async (req: Request, res: Response) => {

    try {

        const userId = req.userId;

        if(!userId){
            return res.status(401).json({
                message: 'Unauthorized'
            });
        }

        const {projectId} = req.params;

        const project =
            await prisma.websiteProject.findUnique({

            where: {
                id: projectId,
                userId
            }
        })

        if(!project){
            return res.status(404).json({
                message: 'Project not found'
            });
        }

        await prisma.websiteProject.update({
            where: {id: projectId},
            data: {
                isPublished: !project.isPublished
            }
        })

        res.json({
            message:
                project.isPublished
                ? 'Project Unpublished'
                : 'Project Published Successfully'
        })

    } catch (error : any) {

        console.log(error.code || error.message);

        res.status(500).json({
            message: error.message
        });
    }
}

// Controller Function to Purchase Credits
export const purchaseCredits = async (req: Request, res: Response) => {

    try {

        interface Plan {
            credits: number;
            amount: number;
        }

        const plans = {
            basic: {credits: 100, amount: 5},
            pro: {credits: 400, amount: 19},
            enterprise: {credits: 1000, amount: 49},
        }

        const userId = req.userId;

        const {planId} =
            req.body as {
                planId: keyof typeof plans
            }

        const origin = req.headers.origin as string;

        const plan: Plan = plans[planId]

        if(!plan){
            return res.status(404).json({
                message: 'Plan not found'
            });
        }

        const transaction =
            await prisma.transaction.create({

            data: {
                userId: userId!,
                planId: req.body.planId,
                amount: plan.amount,
                credits: plan.credits
            }
        })

        const stripe =
            new Stripe(
                process.env.STRIPE_SECRET_KEY as string
            );

        const session =
            await stripe.checkout.sessions.create({

            success_url: `${origin}/loading`,
            cancel_url: `${origin}`,

            line_items: [
                {
                    price_data: {
                        currency: 'usd',

                        product_data: {
                            name:
                                `AiSiteBuilder - ${plan.credits} credits`
                        },

                        unit_amount:
                            Math.floor(transaction.amount) * 100
                    },

                    quantity: 1
                },
            ],

            mode: 'payment',

            metadata: {
                transactionId: transaction.id,
                appId: 'ai-site-builder'
            },

            expires_at:
                Math.floor(Date.now() / 1000) + 30 * 60,
        });

        res.json({
            payment_link: session.url
        })

    } catch (error: any) {

        console.log(error.code || error.message);

        res.status(500).json({
            message: error.message
        });
    }
}


