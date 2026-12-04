import React from "react";

/* textarea 与 System 覆盖式滑块共用全局交互与动效，不占文字布局。 */
export function ScrollbarTextarea(props) {
  return (
    <div className="dp-write-review-textarea-wrap">
      <textarea {...props} className="dp-write-review-textarea" />
    </div>
  );
}
