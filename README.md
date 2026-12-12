# JJ SWEETS

Luxury Lahore bakery demo. Run `npm install` and `npm run dev`. The brand preview is at `/#/brand`.

Run `npm run typecheck` to check TypeScript and `npm run build` for production.

## How to make the 3D mascot
Convert the T-pose reference with an image-to-3D tool.  
Auto-rig with Mixamo and keep identical bone names for all animations.  
Export a skinned FBX or GLB as public/models/mascot/character.glb or character.fbx.  
Export separate clips beside it with the matching skeleton, in FBX or GLB.  
Use anim-idle, anim-walk, anim-reach, anim-keys, anim-carry, anim-pack, anim-mix and anim-wave.  
Include idle for missing actions. The sprite fallback uses public/image/mascot/walk.webp and actions.webp.

## Demo orders and n8n
1. Create a POST Webhook trigger and copy the production URL.
2. Set ORDER_WEBHOOK_URL in Vercel server environment settings.
3. Add a WhatsApp send-message node with customer.phone and confirmationText from the body.
4. Add a second node addressed to the shop owner with the order ID, items and total.
5. Activate the workflow and deploy. Leave credentials empty for demo mode.
6. For direct Cloud API delivery set WHATSAPP_TOKEN, WHATSAPP_PHONE_ID and WHATSAPP_TEMPLATE_NAME with an approved en_US template accepting name, order ID and total. Avoid duplicate customer sends when both integrations are enabled.
