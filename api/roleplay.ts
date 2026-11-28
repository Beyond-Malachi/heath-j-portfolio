import { handleRoleplayRequest } from '../server/sector-sim-studio/roleplay.ts';

export default function roleplay(request: Request) {
  return handleRoleplayRequest(request);
}
