export class AIService {
  static async redraftMessage(originalMessage: string): Promise<string> {
    try {
      // Mock API call - replace with actual AI service endpoint
      const response = await fetch('/api/redraft-message', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ message: originalMessage }),
      });

      if (!response.ok) {
        throw new Error('Failed to redraft message');
      }

      const data = await response.json();
      return data.redraftedMessage;
    } catch (error) {
      // Fallback to simple transformation if API fails
      console.warn('AI service unavailable, using fallback redrafting');
      return this.fallbackRedraft(originalMessage);
    }
  }

  private static fallbackRedraft(message: string): string {
    // Simple fallback transformations to make message less spammy
    let redrafted = message;

    // Replace promotional terms
    const replacements = [
      [/\b(BUY NOW|URGENT|LIMITED TIME)\b/gi, ''],
      [/\b(CLICK HERE|ACT NOW)\b/gi, 'learn more'],
      [/!!+/g, '!'],
      [/\bFREE\b/gi, 'complimentary'],
      [/\b(GUARANTEE|GUARANTEED)\b/gi, 'promise'],
      [/\bSALE\b/gi, 'offer'],
    ];

    replacements.forEach(([pattern, replacement]) => {
      redrafted = redrafted.replace(pattern as RegExp, replacement as string);
    });

    // Add personalization suggestions
    if (!redrafted.includes('{name}') && redrafted.length > 50) {
      redrafted = `Hi {name},\n\n${redrafted}`;
    }

    // Clean up extra spaces
    redrafted = redrafted.replace(/\s+/g, ' ').trim();

    return redrafted;
  }
}