
import { GoogleGenAI } from "@google/genai";

export const transformToCCTV = async (base64Image: string, promptDetails: string, timestamp: string): Promise<string> => {
  // Always obtain API key directly from process.env.API_KEY and initialize right before usage.
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  // Using gemini-2.5-flash-image for image editing tasks as recommended.
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash-image',
    contents: {
      parts: [
        {
          inlineData: {
            data: base64Image.split(',')[1],
            mimeType: 'image/png',
          },
        },
        {
          text: `Transform this image into authentic CCTV surveillance footage. 
          
          Specific Requirements:
          - Perspective: Reframe the subject as though viewed from above or a high corner angle (mounted camera POV).
          - Aesthetic: Low-resolution, slightly grainy, with subtle scanlines or digital noise.
          - Lens: Slight wide-angle distortion.
          - Lighting: Dim or underexposed, like a ${promptDetails}.
          - Color: Minimal color, desaturated, cold blue/green or gray tones.
          - Overlays: Include a red blinking 'REC' indicator, a specific timestamp of "${timestamp}" in the corner, DVR frame markers, and a camera label.
          - Identity: Maintain the subject's identity and pose but reinterpret through a security camera POV.
          
          Negative Constraints: No cinematic lighting, no high-res glamour, no artistic filters, no anime style, no round bokeh, no clean HD perfection. Realistic CCTV style only.`,
        },
      ],
    },
  });

  let imageUrl = '';
  // Check for presence of candidates and parts, then iterate to find the image part.
  if (response.candidates?.[0]?.content?.parts) {
    for (const part of response.candidates[0].content.parts) {
      if (part.inlineData) {
        const base64EncodeString: string = part.inlineData.data;
        imageUrl = `data:image/png;base64,${base64EncodeString}`;
        break; // Exit once the image part is found
      }
    }
  }

  if (!imageUrl) {
    throw new Error('Failed to generate CCTV image');
  }

  return imageUrl;
};
