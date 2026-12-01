import { appContext } from "~/server/context";
import { RestApi } from "~/server/rest";

export const GET = async (req: Request, { params }: { params: Promise<{ key: string }> }) =>
  RestApi.linkStats(appContext(), req, decodeURIComponent((await params).key));
