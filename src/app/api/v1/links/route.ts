import { appContext } from "~/server/context";
import { RestApi } from "~/server/rest";

export const GET = (req: Request) => RestApi.listLinks(appContext(), req);
export const POST = (req: Request) => RestApi.createLink(appContext(), req);
