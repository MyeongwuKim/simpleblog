/** @jest-environment node */
import { tools } from "@/app/lib/server/mcpPosts";
jest.mock("@/app/lib/db",()=>({db:{}}));
jest.mock("next/cache",()=>({revalidateTag:jest.fn()}));
test("every discoverable tool requires OAuth and mirrors the declared scopes",()=>{
  expect(tools.map(t=>t.name)).toEqual(["list_posts","get_post","create_draft","update_post","publish_draft","list_portfolio_projects","get_portfolio_project","create_portfolio_project","update_portfolio_project","upload_portfolio_image","edit_portfolio_images"]);
  for(const tool of tools){
    const scopes=tool.annotations.readOnlyHint?["blog:read"]:["blog:read","blog:write"];
    expect(tool.securitySchemes).toEqual([{type:"oauth2",scopes}]);
    expect(tool._meta.securitySchemes).toEqual(tool.securitySchemes);
  }
});

test("ChatGPT receives the file descriptor alongside write scopes",()=>{
  const tool=tools.find(t=>t.name==="upload_portfolio_image");
  expect(tool?._meta).toMatchObject({"openai/fileParams":["file"]});
  expect(tool?.inputSchema.properties).toMatchObject({
    file:{type:"object",required:["download_url","file_id"],properties:{
      file_name:{type:"string"},mime_type:{type:"string"},download_url:{type:"string"},file_id:{type:"string"},
    }},
  });
});
