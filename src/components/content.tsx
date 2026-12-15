import { RichText } from "@payloadcms/richtext-lexical/react";
import React from "react";
import "./content.css";

function Content(props: any) {
  const richTextData = props?.content || props?.description;

  if (!richTextData) {
    return null;
  }

  if (typeof richTextData === "string") {
    return <div className="no-tailwind whitespace-pre-line">{richTextData}</div>;
  }

  if (typeof richTextData !== "object" || !("root" in richTextData)) {
    return null;
  }

  return (
    <div className="no-tailwind">
      <RichText data={richTextData} />
    </div>
  );
}

export default Content;
