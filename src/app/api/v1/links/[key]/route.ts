import { appContext } from "~/server/context";
import { RestApi } from "~/server/rest";

type Params = { params: Promise<{ key: string }> };

export const GET = async (req: Request, { params }: Params) =>
  RestApi.getLink(appContext(), req, decodeURIComponent((await params).key));

export const DELETE = async (req: Request, { params }: Params) =>
  RestApi.deleteLink(appContext(), req, decodeURIComponent((await params).key));
