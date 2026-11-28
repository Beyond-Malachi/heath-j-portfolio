import type { DialogueTurn, InformationFact, Scenario } from './domain';

export type RoleplayRequest = {
  mode: 'opening' | 'message';
  scenario: Pick<Scenario, 'title'> & {
    learnerRole: string;
    partnerRole: string;
    openInformation: string;
    facts: InformationFact[];
  };
  dialogue: Pick<DialogueTurn, 'speaker' | 'text' | 'revealedFact'>[];
  revealedFactIds: string[];
  message: string;
};

export interface RoleplayResponse {
  reply: string;
  revealedFactIds: string[];
}

export async function requestRoleplayTurn(
  input: RoleplayRequest,
): Promise<RoleplayResponse> {
  let response: Response;

  try {
    response = await fetch('/api/roleplay', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
  } catch {
    throw new Error(
      'Could not reach the roleplay service. Check the connection and try again.',
    );
  }

  let responseBody: string;
  try {
    responseBody = await response.text();
  } catch {
    throw new Error('Could not read the roleplay service response.');
  }

  let payload: unknown;
  try {
    payload = JSON.parse(responseBody) as unknown;
  } catch {
    throw new Error(
      `The roleplay API returned non-JSON content (HTTP ${response.status}). Check that the serverless API route is deployed.`,
    );
  }

  if (!response.ok) {
    const message =
      typeof payload === 'object' &&
      payload !== null &&
      'error' in payload &&
      typeof payload.error === 'string'
        ? payload.error
        : 'The roleplay service could not complete this turn.';
    throw new Error(message);
  }

  if (
    typeof payload !== 'object' ||
    payload === null ||
    !('reply' in payload) ||
    typeof payload.reply !== 'string' ||
    !('revealedFactIds' in payload) ||
    !Array.isArray(payload.revealedFactIds) ||
    !payload.revealedFactIds.every((id) => typeof id === 'string')
  ) {
    throw new Error('The roleplay service returned an invalid response.');
  }

  return {
    reply: payload.reply,
    revealedFactIds: payload.revealedFactIds,
  };
}
