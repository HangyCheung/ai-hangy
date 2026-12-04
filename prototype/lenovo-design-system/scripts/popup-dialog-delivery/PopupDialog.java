package com.lenovo.popupdialog;

import android.app.Activity;
import android.app.Dialog;
import android.content.Context;
import android.content.res.Configuration;
import android.content.res.Resources;
import android.content.res.ColorStateList;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.graphics.drawable.RippleDrawable;
import android.os.Build;
import android.view.Gravity;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import android.widget.Button;
import android.widget.CheckBox;
import android.widget.EditText;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.RatingBar;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.FrameLayout;
import android.widget.ProgressBar;
import android.widget.Toast;

public final class PopupDialog {
  private PopupDialog() {}

  public interface Callback {
    void onAction(String caseId, String action, boolean checked, String comment, float rating);
  }

  private static final class Case {
    final String id, title, copy, checkbox, hint, release;
    final String[] buttons;
    final int primary, phoneInset, artHeight, light, dark;
    final boolean left, stack, required, padOnly, detail, editor;

    Case(String id, String title, String copy, String checkbox, String hint, String release,
         String[] buttons, int primary, int phoneInset, boolean left, boolean stack,
         boolean required, boolean padOnly, boolean detail, boolean editor, int artHeight, int light, int dark) {
      this.id=id; this.title=title; this.copy=copy; this.checkbox=checkbox; this.hint=hint;
      this.release=release; this.buttons=buttons; this.primary=primary; this.phoneInset=phoneInset;
      this.left=left; this.stack=stack; this.required=required; this.padOnly=padOnly;
      this.detail=detail; this.editor=editor; this.artHeight=artHeight; this.light=light; this.dark=dark;
    }
  }

  /* SURVEY_DATA */

  private static final Case[] CASES = {
/* CASE_DATA */
  };

  /** Returns false for an unknown case, or a Pad-only case opened on Phone. */
  public static boolean show(Activity activity, String caseId, boolean dark, boolean preview, Callback callback) {
    for (Case item : CASES) {
      if (item.id.equals(caseId)) return bind(activity, item, dark, preview, callback);
    }
    return false;
  }

  private static boolean bind(Activity activity, Case item, boolean dark, boolean preview, Callback callback) {
    Configuration config = new Configuration(activity.getResources().getConfiguration());
    config.uiMode = (config.uiMode & ~Configuration.UI_MODE_NIGHT_MASK)
        | (dark ? Configuration.UI_MODE_NIGHT_YES : Configuration.UI_MODE_NIGHT_NO);
    Context themed = activity.createConfigurationContext(config);
    Resources res = themed.getResources();
    boolean pad = res.getBoolean(R.bool.popup_is_pad);
    if (item.padOnly && !pad) return false;
    Dialog dialog = new Dialog(activity, R.style.PopupDeliveryDialog);
    android.view.ContextThemeWrapper viewContext = new android.view.ContextThemeWrapper(themed, R.style.PopupDeliveryDialog);
    LinearLayout panel = (LinearLayout) android.view.LayoutInflater.from(viewContext).inflate(R.layout.lenovo_v2_popup_dialog, null);
    Context ctx = panel.getContext();
    FrameLayout stage = new FrameLayout(ctx);
    stage.addView(panel);
    int screen = res.getDisplayMetrics().widthPixels;
    int side = dim(ctx,R.dimen.popup_pad_inset);
    int standard = dim(ctx,R.dimen.popup_panel_width) + dim(ctx,R.dimen.popup_panel_half);
    int w = !pad ? screen : Math.min(screen - 2 * side, item.detail
      ? Math.round(res.getFraction(R.fraction.popup_width_ratio,screen,screen)) : standard);
    int inset = pad ? side : dim(ctx,R.dimen.popup_action_inset);
    int corner = dim(ctx,R.dimen.popup_corner);
    GradientDrawable panelBackground = new GradientDrawable();
    panelBackground.setColor(color(ctx,R.color.popup_panel));
    panelBackground.setCornerRadii(new float[]{corner,corner,corner,corner,pad?corner:0,pad?corner:0,pad?corner:0,pad?corner:0});
    panel.setBackground(panelBackground);
    panel.setClipToOutline(false);

    ImageView art = panel.findViewById(R.id.popup_art);
    if (item.artHeight > 0) {
      int m = dim(ctx,R.dimen.popup_image_inset);
      LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(w-2*m, Math.round((w-2*m)*item.artHeight/328f));
      lp.gravity=Gravity.CENTER_HORIZONTAL;
      if (!pad) lp.topMargin=dim(ctx,R.dimen.popup_text_gap);
      art.setLayoutParams(lp);
      art.setBackground(round(color(ctx,R.color.popup_panel),dim(ctx,R.dimen.popup_art_corner)));
      art.setClipToOutline(true);
      art.setImageResource(dark ? item.dark : item.light);
      art.setVisibility(View.VISIBLE);
    }
    if (item.required) {
      ImageView warning = new ImageView(ctx);
      warning.setImageResource(R.drawable.popup_warning);
      LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(dim(ctx,R.dimen.popup_icon_size),dim(ctx,R.dimen.popup_icon_size));
      lp.gravity=Gravity.CENTER_HORIZONTAL;
      panel.addView(warning,1,lp);
    }

    TextView title = panel.findViewById(R.id.popup_title);
    title.setText(item.title);
    int v = dim(ctx,R.dimen.popup_section_gap);
    boolean survey = item.id.equals("satisfaction") || item.id.equals("nps") || item.id.equals("search-feedback");
    boolean titlebar = item.detail && pad || survey;
    title.setPadding(inset,titlebar ? 0 : v,inset, titlebar ? 0 : dim(ctx,R.dimen.popup_text_gap));
    Button close = panel.findViewById(R.id.popup_close);
    if (titlebar) {
      title.setTextSize(android.util.TypedValue.COMPLEX_UNIT_PX,dim(ctx,survey ? R.dimen.popup_survey_title : R.dimen.popup_detail_title));
      title.setMinHeight(dim(ctx,R.dimen.popup_titlebar_height));
      title.setPadding(inset+dim(ctx,R.dimen.popup_button_height),0,inset+dim(ctx,R.dimen.popup_button_height),0);
      close.setVisibility(View.VISIBLE);
      /* 必须用 ColorStateList 而不是单色：写单色会把 XML 里的按下态选择器覆盖掉，
         真机按下去图标不会变色。按下 text/2、默认 text/1 由 popup_close_tint 提供。 */
      close.setTextColor(ctx.getColorStateList(R.color.popup_close_tint));
      close.setOnClickListener(b -> dialog.dismiss());
    }

    LinearLayout info = panel.findViewById(R.id.popup_info);
    LinearLayout body = panel.findViewById(R.id.popup_body);
    LinearLayout preferences = panel.findViewById(R.id.popup_preferences);
    LinearLayout actions = panel.findViewById(R.id.popup_actions);
    ScrollView scroll = panel.findViewById(R.id.popup_scroll);
    scroll.setScrollBarStyle(View.SCROLLBARS_INSIDE_OVERLAY);
    scroll.setScrollbarFadingEnabled(true);scroll.setScrollBarFadeDuration(150);scroll.setScrollBarDefaultDelayBeforeFade(1000);
    scroll.setScrollBarSize(dim(ctx,R.dimen.popup_scrollbar_width));
    if(Build.VERSION.SDK_INT>=29)scroll.setVerticalScrollbarThumbDrawable(round(color(ctx,R.color.popup_scrollbar),dim(ctx,R.dimen.popup_scrollbar_width)));
    int bodyInset = !pad && !item.detail && !item.required && !item.id.startsWith("privacy") &&
        !item.id.equals("delete-download") ? inset + dim(ctx,R.dimen.popup_text_gap) : inset;
    for (View region : new View[]{info,body,preferences}) region.setPadding(bodyInset,0,bodyInset,0);
    boolean hasRelease = !item.release.isEmpty();
    if (hasRelease) {
      LinearLayout row = new LinearLayout(ctx);
      row.setGravity(Gravity.CENTER_VERTICAL);
      ImageView logo = new ImageView(ctx);
      logo.setImageResource(R.drawable.popup_store_0);
      int size = dim(ctx,R.dimen.popup_icon_size);
      row.addView(logo,new LinearLayout.LayoutParams(size,size));
      TextView app = text(ctx,"应用商店\n119M｜新版本7.8.47",false);
      LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-1,-2);
      lp.setMarginStart(dim(ctx,R.dimen.popup_text_gap));
      row.addView(app,lp);
      info.addView(row);
      body.addView(text(ctx,"更新说明：\n\n"+item.release,false));
    } else if (!item.copy.isEmpty()) body.addView(text(ctx,item.copy,!item.left));
    CheckBox check = new CheckBox(ctx);
    if (!item.checkbox.isEmpty()) {
      check.setText(item.checkbox);
      check.setPadding(0,0,0,0);
      check.setTextColor(color(ctx,R.color.popup_text));
      check.setButtonTintList(new ColorStateList(new int[][]{new int[]{android.R.attr.state_checked},new int[]{}},new int[]{color(ctx,R.color.popup_accent),color(ctx,R.color.popup_border)}));
      preferences.addView(check);
    }
    if (!item.hint.isEmpty()) {
      TextView hint = text(ctx,item.hint,false);
      hint.setTextColor(color(ctx,R.color.popup_secondary));
      hint.setTextSize(android.util.TypedValue.COMPLEX_UNIT_PX,dim(ctx,R.dimen.popup_hint_size));
      preferences.addView(hint);
    }
    RatingBar stars = new RatingBar(ctx);
    EditText comment = new OverlayInput(ctx);
    if (item.editor) {
      body.addView(text(ctx,"点击星星评分",false));
      stars.setNumStars(5);
      stars.setStepSize(1);
      stars.setProgressTintList(ColorStateList.valueOf(color(ctx,R.color.popup_accent)));
      body.addView(stars,new LinearLayout.LayoutParams(-2,-2));
      comment.setTextColor(color(ctx,R.color.popup_text));
      comment.setHintTextColor(color(ctx,R.color.popup_secondary));
      comment.setHint("我要说几句");
      comment.setMinLines(3);
      comment.setGravity(Gravity.TOP);
      comment.setBackground(round(color(ctx,R.color.popup_field),dim(ctx,R.dimen.popup_art_corner)));
      int inputInset=dim(ctx,R.dimen.popup_input_padding);
      comment.setPadding(inputInset,inputInset,inputInset,inputInset);
      LinearLayout field = new LinearLayout(ctx);field.setOrientation(LinearLayout.VERTICAL);
      field.setBackground(round(color(ctx,R.color.popup_field),dim(ctx,R.dimen.popup_art_corner)));field.setClipToOutline(true);
      comment.setBackgroundColor(Color.TRANSPARENT);
      int fieldHeight=dim(ctx,pad?R.dimen.popup_field_pad:R.dimen.popup_field_phone);
      field.addView(comment,new LinearLayout.LayoutParams(-1,0,1));
      LinearLayout counter=counter(ctx,140,false,true);field.addView(counter);
      body.addView(field,new LinearLayout.LayoutParams(-1,fieldHeight));
    }
    if (body.getChildCount()>0) body.setPadding(bodyInset,0,bodyInset,v);
    if (preferences.getChildCount()>0) preferences.setPadding(bodyInset,0,bodyInset,v);
    boolean vertical = !pad && item.stack;
    actions.setOrientation(vertical ? LinearLayout.VERTICAL : LinearLayout.HORIZONTAL);
    int horizontal = pad ? side : dp(ctx,item.phoneInset);
    actions.setPadding(horizontal,0,horizontal,pad ? dim(ctx,R.dimen.popup_action_inset) : dim(ctx,R.dimen.popup_bottom_gap));
    actions.setGravity(Gravity.CENTER);
    for (int i=0;i<item.buttons.length;i++) {
      int idx = item.buttons.length == 2 && ((vertical && item.primary == 1) || (!vertical && item.primary == 0)) ? 1-i : i;
      String label = item.buttons[idx];
      boolean primary = idx == item.primary;
      boolean ghost = item.id.equals("update-detail");
      Button button = new Button(ctx);
      button.setAllCaps(false);
      button.setText(label);
      button.setTextSize(android.util.TypedValue.COMPLEX_UNIT_PX,dim(ctx,R.dimen.popup_button_size));
      button.setTypeface(Typeface.create("sans-serif-medium",Typeface.NORMAL));
      button.setTextColor(color(ctx,ghost ? R.color.popup_accent : primary ? R.color.popup_on_accent : R.color.popup_text));
      int fill = ghost ? Color.TRANSPARENT : color(ctx,primary ? R.color.popup_accent : R.color.popup_neutral);
      button.setBackground(new RippleDrawable(ColorStateList.valueOf(color(ctx,R.color.popup_neutral)),round(fill,dim(ctx,R.dimen.popup_button_height)/2),null));
      int buttonWidth = ghost ? -2 : vertical ? -1 : 0;
      LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(buttonWidth,dim(ctx,R.dimen.popup_button_height),buttonWidth==0?1:0);
      if (i>0) {
        if (vertical) lp.topMargin=dim(ctx,R.dimen.popup_button_gap);
        else lp.setMarginStart(dim(ctx,R.dimen.popup_button_gap));
      }
      actions.addView(button,lp);
      if (primary && item.required) {
        button.setEnabled(false);
        button.setAlpha(.5f);
        check.setOnCheckedChangeListener((view,checked)->{button.setEnabled(checked);button.setAlpha(checked?1f:.5f);});
      }
      if(item.editor) {
        /* 计数行只保留右侧计数，取行内最后一个 TextView。 */
        LinearLayout row=(LinearLayout)((LinearLayout)body.getChildAt(body.getChildCount()-1)).getChildAt(1);
        TextView count=(TextView)row.getChildAt(row.getChildCount()-1);
        watch(comment,count,button,140,true);
      }
      button.setOnClickListener(view -> {
        if(item.editor){submit(ctx,item.id,dialog,button,false,comment.getText().toString(),stars.getRating(),callback);return;}
        if(item.required && preview) {
          int stableHeight=panel.getHeight();
          panel.setMinimumHeight(stableHeight);
          FrameLayout loading=new FrameLayout(ctx);loading.setBackground(round(color(ctx,R.color.popup_panel),corner));
          LinearLayout message=new LinearLayout(ctx);message.setGravity(Gravity.CENTER);message.setOrientation(LinearLayout.VERTICAL);
          message.addView(new ProgressBar(ctx));message.addView(text(ctx,"正在卸载，请等待...",true));
          loading.addView(message,new FrameLayout.LayoutParams(-1,-1));stage.addView(loading,new FrameLayout.LayoutParams(-1,stableHeight));
          dialog.setCancelable(false);dialog.setCanceledOnTouchOutside(false);
          loading.postDelayed(()->{dialog.dismiss();Toast.makeText(ctx,"3个应用卸载成功",Toast.LENGTH_SHORT).show();},1000);return;
        }
        if (callback != null) callback.onAction(item.id,label,check.isChecked(),comment.getText().toString(),stars.getRating());
        dialog.dismiss();
      });
    }

    if (survey) bindSurvey(ctx,item,dialog,title,close,body,actions,callback);

    dialog.setContentView(stage);
    dialog.setCanceledOnTouchOutside(true);
    Window window = dialog.getWindow();
    if (window == null) return false;
    window.setBackgroundDrawableResource(android.R.color.transparent);
    window.addFlags(WindowManager.LayoutParams.FLAG_DIM_BEHIND);
    float sheet = Color.alpha(color(ctx,R.color.popup_sheet))/255f;
    float alert = Color.alpha(color(ctx,R.color.popup_alert))/255f;
    float dim = item.id.equals("update-detail") ? .25f : item.id.equals("view-review") ? alert
      : dark && (!item.detail || preview && item.editor) ? .70f : sheet;
    int blur = item.id.equals("update-detail") ? 12 : item.id.equals("view-review") || item.editor && !pad ? 18 : 0;
    WindowManager.LayoutParams params = window.getAttributes();
    params.dimAmount=dim;
    params.gravity=pad?Gravity.CENTER:Gravity.BOTTOM;
    if (blur>0 && Build.VERSION.SDK_INT>=31) {
      params.flags |= WindowManager.LayoutParams.FLAG_BLUR_BEHIND;
      params.setBlurBehindRadius(dp(ctx,blur));
    }
    window.setAttributes(params);
    if (item.editor) {
      window.setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE);
      comment.requestFocus();
      comment.post(()->((android.view.inputmethod.InputMethodManager)ctx.getSystemService(Context.INPUT_METHOD_SERVICE)).showSoftInput(comment,android.view.inputmethod.InputMethodManager.SHOW_IMPLICIT));
    }
    int screenHeight = res.getDisplayMetrics().heightPixels;
    int max = pad && item.detail ? dp(ctx,400) : !pad && !item.editor && !survey ? Math.round(screenHeight*.8f)
      : screenHeight-(pad?2*side:0);
    panel.measure(View.MeasureSpec.makeMeasureSpec(w,View.MeasureSpec.EXACTLY),View.MeasureSpec.makeMeasureSpec(0,View.MeasureSpec.UNSPECIFIED));
    if (panel.getMeasuredHeight()>max) {
      scroll.getLayoutParams().height = Math.max(0,max-panel.getMeasuredHeight()+scroll.getMeasuredHeight());
    }
    dialog.show();
    window.setLayout(w,-2);
    return true;
  }

  private static Button surveyButton(Context ctx, String label) {
    Button b = new Button(ctx); b.setText(label); b.setAllCaps(false);
    b.setMinWidth(0); b.setMinimumWidth(0); b.setPadding(0,0,0,0);
    b.setTextSize(android.util.TypedValue.COMPLEX_UNIT_PX,dim(ctx,R.dimen.popup_chip_size));
    b.setTextColor(color(ctx,R.color.popup_secondary));
    b.setBackground(round(color(ctx,R.color.popup_neutral),dim(ctx,R.dimen.popup_corner)));
    return b;
  }

  private static void bindSurvey(Context ctx, Case item, Dialog dialog, TextView title, Button close,
      LinearLayout body, LinearLayout actions, Callback callback) {
    int gap=dim(ctx,R.dimen.popup_text_gap),height=dim(ctx,R.dimen.popup_chip_height);
    final int[] score={-1};
    close.setOnClickListener(v->{if(callback!=null)callback.onAction(item.id,"关闭",false,"",score[0]);dialog.dismiss();});
    if(item.id.equals("nps")) {
      LinearLayout row=new LinearLayout(ctx); body.addView(row,new LinearLayout.LayoutParams(-1,-2));
      Button[] scores=new Button[11];
      for(int i=0;i<=10;i++) {
        final int value=i;Button b=surveyButton(ctx,String.valueOf(i));scores[i]=b;
        LinearLayout.LayoutParams lp=new LinearLayout.LayoutParams(0,height,1);if(i>0)lp.setMarginStart(dim(ctx,R.dimen.popup_bottom_gap)/2);row.addView(b,lp);
        b.setOnClickListener(v->{if(callback!=null)callback.onAction(item.id,String.valueOf(value),false,"",value);dialog.dismiss();});
      }
      LinearLayout scale=new LinearLayout(ctx);scale.setPadding(0,gap,0,0);body.addView(scale);
      for(int i=0;i<2;i++) {
        LinearLayout label=new LinearLayout(ctx);label.setGravity((i==0?Gravity.START:Gravity.END)|Gravity.CENTER_VERTICAL);
        ImageView face=new ImageView(ctx);face.setImageResource(i==0?R.drawable.popup_survey_face_3:R.drawable.popup_survey_face_4);
        int size=dim(ctx,R.dimen.popup_chip_size);label.addView(face,new LinearLayout.LayoutParams(size,size));label.addView(text(ctx,i==0?"非常不愿意":"非常愿意",false));scale.addView(label,new LinearLayout.LayoutParams(0,-2,1));
      }
      return;
    }
    if(item.id.equals("search-feedback")){bindFeedback(ctx,item,dialog,body,actions,callback,-1);return;}
    LinearLayout faces=new LinearLayout(ctx);body.addView(faces);
    int[] icons={R.drawable.popup_survey_face_0,R.drawable.popup_survey_face_1,R.drawable.popup_survey_face_2};
    for(int i=0;i<3;i++) {
      final int choice=i;LinearLayout option=new LinearLayout(ctx);option.setOrientation(LinearLayout.VERTICAL);option.setGravity(Gravity.CENTER);
      ImageView face=new ImageView(ctx);face.setImageResource(icons[i]);int size=dim(ctx,R.dimen.popup_checkbox_size)*2;option.addView(face,new LinearLayout.LayoutParams(size,size));
      TextView label=text(ctx,SATISFACTION_OPTIONS[i],true);label.setPadding(0,gap,0,0);option.addView(label);option.setContentDescription(SATISFACTION_OPTIONS[i]);option.setFocusable(true);
      faces.addView(option,new LinearLayout.LayoutParams(0,-2,1));
      option.setOnClickListener(v->{
        if(choice==2){if(callback!=null)callback.onAction(item.id,SATISFACTION_OPTIONS[choice],false,"",choice);dialog.dismiss();return;}
        title.setText("请指出不足，我来改善");
        bindFeedback(ctx,item,dialog,body,actions,callback,choice);

      });
    }
  }

  public interface SubmissionResult { void success(); void failure(); }
  public interface SubmissionCallback extends Callback {
    void onSubmit(String caseId, boolean checked, String text, float rating, SubmissionResult result);
  }
  private static void submit(Context ctx,String id,Dialog dialog,Button button,boolean checked,String text,float rating,Callback callback) {
    button.setEnabled(false);
    final boolean[] completed={false};
    SubmissionResult result=new SubmissionResult(){
      private void finish(boolean success){dialog.getWindow().getDecorView().post(()->{
        if(completed[0]||!dialog.isShowing())return;completed[0]=true;
        if(success)dialog.dismiss();else button.setEnabled(true);
        Toast.makeText(ctx,success?"提交成功":"提交失败，请重试",Toast.LENGTH_SHORT).show();
      });}
      public void success(){finish(true);}public void failure(){finish(false);}
    };
    if(callback instanceof SubmissionCallback)((SubmissionCallback)callback).onSubmit(id,checked,text,rating,result);
    else {if(callback!=null)callback.onAction(id,"提交",checked,text,rating);result.success();}
  }
  private static LinearLayout counter(Context ctx,int limit) { return counter(ctx,limit,true,false); }
  /* 写评论行只保留右侧计数，不显示「不超过 N 字」提示；反馈等其他表单仍保留左侧提示。
     excess=true 的写评论初值为「0/上限」，随输入更新已输入字数。 */
  private static LinearLayout counter(Context ctx,int limit,boolean showHint,boolean excess) {
    LinearLayout row=new LinearLayout(ctx);int x=dim(ctx,R.dimen.popup_input_padding),y=dim(ctx,R.dimen.popup_count_padding);row.setPadding(x,y,x,y);
    row.setGravity(android.view.Gravity.END);
    TextView right=text(ctx,"0/"+limit,false);right.setTextSize(android.util.TypedValue.COMPLEX_UNIT_PX,dim(ctx,R.dimen.popup_count_size));right.setTextColor(color(ctx,R.color.popup_secondary));
    if(showHint){
      TextView left=text(ctx,"不超过"+limit+"字",false);
      left.setTextSize(android.util.TypedValue.COMPLEX_UNIT_PX,dim(ctx,R.dimen.popup_count_size));left.setTextColor(color(ctx,R.color.popup_secondary));
      row.addView(left,new LinearLayout.LayoutParams(0,-2,1));
    }
    row.addView(right);return row;
  }
  /* 写评论计数为「已输入/140」：满 140 时只把前段数字染 red/6，后段 /140 保持 text/2。
     用同一个 TextView + SpannableString 染色，不新增 View、不改计数行布局。 */
  private static void writeReviewCount(TextView count,int len,int limit) {
    android.content.Context ctx=count.getContext();
    int secondary=color(ctx,R.color.popup_secondary), error=color(ctx,R.color.popup_error);
    String head=String.valueOf(len), tail="/"+limit;
    android.text.SpannableString value=new android.text.SpannableString(head+tail);
    value.setSpan(new android.text.style.ForegroundColorSpan(len>=limit?error:secondary),0,head.length(),android.text.Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
    value.setSpan(new android.text.style.ForegroundColorSpan(secondary),head.length(),head.length()+tail.length(),android.text.Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
    count.setText(value);
  }
  /* excess=true 为写评论：写满即截断、计数按「已输入/上限」，满额前段转红，提交始终可用；
     excess=false 为反馈：显示「已输入/上限」，超出转红并禁用。 */
  private static void watch(EditText input,TextView count,Button submit,int limit,boolean excess) {
    if(excess) {
      /* 按 Unicode 码点截到上限（参照 AOSP LengthFilter 的 room 算法）：
         room 里扣掉本次替换会删掉的已有字符，删除时 source 为空、直接放行。 */
      input.setFilters(new android.text.InputFilter[]{(source,start,end,dest,dstart,dend)->{
        int room=limit-(Character.codePointCount(dest,0,dest.length())-Character.codePointCount(dest,dstart,dend));
        if(room<=0) return "";
        if(Character.codePointCount(source,start,end)<=room) return null;
        int cut=end;
        while(cut>start&&Character.codePointCount(source,start,cut)>room) cut-=Character.charCount(source.codePointBefore(cut));
        return source.subSequence(start,cut);
      }});
    }
    input.addTextChangedListener(new android.text.TextWatcher(){
      public void beforeTextChanged(CharSequence s,int start,int n,int after){}
      public void onTextChanged(CharSequence s,int start,int before,int n){
        int len=Character.codePointCount(s,0,s.length());boolean over=len>limit;
        if(excess) writeReviewCount(count,len,limit);
        else {count.setText(len+"/"+limit);count.setTextColor(color(input.getContext(),over?R.color.popup_error:R.color.popup_secondary));}
        submit.setEnabled(!over);submit.setAlpha(over?.5f:1f);
      }
      public void afterTextChanged(android.text.Editable s){}
    });
  }
  private static void bindFeedback(Context ctx,Case item,Dialog dialog,LinearLayout body,LinearLayout actions,Callback callback,int choice) {
    body.removeAllViews();actions.removeAllViews();
    boolean search=item.id.equals("search-feedback");boolean pad=ctx.getResources().getBoolean(R.bool.popup_is_pad);
    String[] reasons=search?SEARCH_FEEDBACK_REASONS:FEEDBACK_REASONS;
    java.util.LinkedHashSet<String> selected=new java.util.LinkedHashSet<>();
    java.util.ArrayList<Button> choices=new java.util.ArrayList<>();
    int columns=search?2:4,gap=dim(ctx,R.dimen.popup_text_gap),height=dim(ctx,R.dimen.popup_chip_height);
    for(int i=0;i<reasons.length;i+=columns){
      LinearLayout row=new LinearLayout(ctx);body.addView(row);
      for(int j=i;j<Math.min(i+columns,reasons.length);j++){
        String reason=reasons[j];Button button=surveyButton(ctx,reason);choices.add(button);
        LinearLayout.LayoutParams lp=new LinearLayout.LayoutParams(0,height,1);lp.bottomMargin=gap;if(j>i)lp.setMarginStart(gap);row.addView(button,lp);
        button.setOnClickListener(v->{if(search){selected.clear();selected.add(reason);}else if(!selected.remove(reason))selected.add(reason);
          for(Button b:choices){boolean on=selected.contains(b.getText().toString());b.setTextColor(color(ctx,on?R.color.popup_on_accent:R.color.popup_secondary));b.setBackground(round(color(ctx,on?R.color.popup_accent:R.color.popup_neutral),dim(ctx,R.dimen.popup_corner)));}
        });
      }
    }
    LinearLayout field=new LinearLayout(ctx);field.setOrientation(LinearLayout.VERTICAL);field.setBackground(round(color(ctx,R.color.popup_field),dim(ctx,R.dimen.popup_art_corner)));field.setClipToOutline(true);
    EditText input=new OverlayInput(ctx);input.setTextColor(color(ctx,R.color.popup_text));input.setHintTextColor(color(ctx,R.color.popup_secondary));input.setHint(search?"请对要找的应用名称、类型、特点等进行补充":"您可以把不满意的地方写出来，我们会认真对待并改善");input.setGravity(Gravity.TOP);int inset=dim(ctx,R.dimen.popup_input_padding);input.setPadding(inset,inset,inset,inset);input.setBackgroundColor(Color.TRANSPARENT);
    field.addView(input,new LinearLayout.LayoutParams(-1,0,1));LinearLayout count=counter(ctx,FEEDBACK_LIMIT);field.addView(count);body.addView(field,new LinearLayout.LayoutParams(-1,dim(ctx,pad?R.dimen.popup_field_pad:R.dimen.popup_field_phone)));
    Button submit=surveyButton(ctx,"提交反馈");submit.setTextColor(color(ctx,R.color.popup_on_accent));submit.setTextSize(android.util.TypedValue.COMPLEX_UNIT_PX,dim(ctx,R.dimen.popup_button_size));submit.setBackground(round(color(ctx,R.color.popup_accent),dim(ctx,R.dimen.popup_corner)));actions.addView(submit,new LinearLayout.LayoutParams(-1,dim(ctx,R.dimen.popup_button_height)));
    watch(input,(TextView)count.getChildAt(1),submit,FEEDBACK_LIMIT,false);
    submit.setOnClickListener(v->submit(ctx,item.id,dialog,submit,false,android.text.TextUtils.join("、",selected)+"\n"+input.getText(),choice,callback));
    dialog.getWindow().setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE);input.requestFocus();input.post(()->((android.view.inputmethod.InputMethodManager)ctx.getSystemService(Context.INPUT_METHOD_SERVICE)).showSoftInput(input,android.view.inputmethod.InputMethodManager.SHOW_IMPLICIT));
  }
  private static final class OverlayInput extends EditText {
    private final android.graphics.Paint paint=new android.graphics.Paint(android.graphics.Paint.ANTI_ALIAS_FLAG);
    private float alpha=0;private boolean holding;private android.animation.ValueAnimator fade;
    private final Runnable hide=()->animateAlpha(0);
    OverlayInput(Context ctx){super(ctx);setVerticalScrollBarEnabled(false);setHorizontalScrollBarEnabled(false);}
    private void animateAlpha(float target){if(fade!=null)fade.cancel();fade=android.animation.ValueAnimator.ofFloat(alpha,target);fade.setDuration(150);fade.addUpdateListener(v->{alpha=(Float)v.getAnimatedValue();invalidate();});fade.start();}
    private void active(){if(paint==null)return;removeCallbacks(hide);if(alpha<1)animateAlpha(1);if(!holding)postDelayed(hide,1000);}
    @Override protected void onTextChanged(CharSequence s,int start,int before,int count){super.onTextChanged(s,start,before,count);if(paint!=null)active();}
    @Override protected void onScrollChanged(int l,int t,int oldl,int oldt){super.onScrollChanged(l,t,oldl,oldt);active();}
    @Override public boolean onTouchEvent(android.view.MotionEvent e){holding=e.getActionMasked()!=android.view.MotionEvent.ACTION_UP&&e.getActionMasked()!=android.view.MotionEvent.ACTION_CANCEL;active();return super.onTouchEvent(e);}
    @Override protected void onDraw(android.graphics.Canvas canvas){super.onDraw(canvas);if(getLayout()==null)return;float content=getLayout().getHeight()+getCompoundPaddingTop()+getCompoundPaddingBottom(),range=content-getHeight();if(range<=0||alpha<=0)return;
      float inset=dim(getContext(),R.dimen.popup_input_padding),width=dim(getContext(),R.dimen.popup_scrollbar_width),track=getHeight()-2*inset,h=track*getHeight()/content,top=inset+Math.max(0,Math.min(1,getScrollY()/range))*(track-h),left=getWidth()-dim(getContext(),R.dimen.popup_scrollbar_offset)-width;
      paint.setColor(color(getContext(),R.color.popup_scrollbar));paint.setAlpha(Math.round(Color.alpha(color(getContext(),R.color.popup_scrollbar))*alpha));canvas.drawRoundRect(left+getScrollX(),top+getScrollY(),left+width+getScrollX(),top+h+getScrollY(),width,width,paint);
    }
    @Override protected void onDetachedFromWindow(){removeCallbacks(hide);if(fade!=null)fade.cancel();super.onDetachedFromWindow();}
  }

  private static int dp(Context c,int n) {return Math.round(n*c.getResources().getDisplayMetrics().density);}
  private static int dim(Context c,int r) {return c.getResources().getDimensionPixelSize(r);}
  private static int color(Context c,int r) {return c.getColor(r);}
  private static GradientDrawable round(int c,int radius) {
    GradientDrawable d = new GradientDrawable(); d.setColor(c); d.setCornerRadius(radius); return d;
  }
  private static TextView text(Context ctx,String value,boolean center) {
    TextView text = new TextView(ctx);
    text.setText(value);
    text.setTextColor(color(ctx,R.color.popup_text));
    text.setTextSize(android.util.TypedValue.COMPLEX_UNIT_PX,dim(ctx,R.dimen.popup_body_size));
    text.setLineSpacing(0,1.5f);
    text.setGravity(center?Gravity.CENTER:Gravity.START);
    return text;
  }
}
