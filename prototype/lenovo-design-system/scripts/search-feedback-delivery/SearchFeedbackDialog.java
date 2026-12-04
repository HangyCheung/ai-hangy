package com.lenovo.delivery.searchfeedback;

import android.app.Activity;
import android.app.Dialog;
import android.content.Context;
import android.content.res.ColorStateList;
import android.content.res.Configuration;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.text.Editable;
import android.text.TextWatcher;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.LayoutInflater;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import android.view.inputmethod.InputMethodManager;
import android.widget.Button;
import android.widget.EditText;
import android.widget.ImageButton;
import android.widget.LinearLayout;
import android.widget.TextView;

/** Search feedback only. The host owns networking and submit success/failure UI. */
public final class SearchFeedbackDialog {
  private SearchFeedbackDialog() {}
  public interface Callback {
    void onSubmit(String reason, String comment);
    void onClose();
  }
  private static final String[] REASONS = {/* REASONS */};
  public static Dialog show(Activity activity, boolean dark, Callback callback) {
    Configuration config=new Configuration(activity.getResources().getConfiguration());
    config.uiMode=(config.uiMode & ~Configuration.UI_MODE_NIGHT_MASK) | (dark?Configuration.UI_MODE_NIGHT_YES:Configuration.UI_MODE_NIGHT_NO);
    Context ctx=new android.view.ContextThemeWrapper(activity.createConfigurationContext(config),R.style.SearchFeedbackTheme);
    boolean pad=ctx.getResources().getBoolean(R.bool.feedback_is_pad);
    Dialog dialog=new Dialog(activity,R.style.SearchFeedbackTheme);
    LinearLayout panel=(LinearLayout)LayoutInflater.from(ctx).inflate(R.layout.lenovo_v2_search_feedback,null);
    ((android.view.ViewGroup)panel.findViewById(R.id.delivery_title_slot)).addView(LayoutInflater.from(ctx).inflate(R.layout.lenovo_search_feedback_header,null));
    panel.setBackground(shape(ctx,R.color.feedback_panel,R.dimen.feedback_corner));
    if(!pad){
      int r=dim(ctx,R.dimen.feedback_corner);
      GradientDrawable bg=(GradientDrawable)panel.getBackground();
      bg.setCornerRadii(new float[]{r,r,r,r,0,0,0,0});
    }
    LinearLayout reasons=panel.findViewById(R.id.feedback_reasons);
    LinearLayout field=panel.findViewById(R.id.feedback_field);
    field.setBackground(shape(ctx,R.color.feedback_field,R.dimen.feedback_field_corner));
    EditText input=panel.findViewById(R.id.feedback_input);
    Button submit=panel.findViewById(R.id.feedback_submit);
    ImageButton close=panel.findViewById(R.id.feedback_close);
    close.setBackground(shape(ctx,R.color.feedback_neutral,R.dimen.feedback_corner));
    close.setImageTintList(ColorStateList.valueOf(ctx.getColor(R.color.feedback_text)));
    submit.setBackground(shape(ctx,R.color.feedback_accent,R.dimen.feedback_corner));
    submit.setTextColor(ctx.getColor(R.color.feedback_on_accent));
    TextView count=panel.findViewById(R.id.feedback_count);
    final String[] selected={""};
    final boolean[] submitted={false};
    Button[] chips=new Button[REASONS.length];
    for(int i=0;i<REASONS.length;i++){
      final String reason=REASONS[i];
      Button chip=new Button(ctx);chips[i]=chip;
      chip.setText(reason);chip.setAllCaps(false);chip.setMinWidth(0);chip.setMinimumWidth(0);
      chip.setTextSize(TypedValue.COMPLEX_UNIT_PX,dim(ctx,R.dimen.feedback_chip_text));
      chip.setPadding(dim(ctx,R.dimen.feedback_chip_inset),0,dim(ctx,R.dimen.feedback_chip_inset),0);
      chip.setBackground(shape(ctx,R.color.feedback_neutral,R.dimen.feedback_corner));
      chip.setTextColor(ctx.getColor(R.color.feedback_secondary));
      chip.setOnClickListener(v->{selected[0]=reason;for(Button b:chips){boolean active=b.getText().toString().equals(reason);b.setSelected(active);b.setTextColor(ctx.getColor(active?R.color.feedback_on_accent:R.color.feedback_secondary));b.setBackground(shape(ctx,active?R.color.feedback_accent:R.color.feedback_neutral,R.dimen.feedback_corner));b.setTypeface(null,active?Typeface.BOLD:Typeface.NORMAL);}});
    }
    int width=pad?dim(ctx,R.dimen.feedback_pad_width):ctx.getResources().getDisplayMetrics().widthPixels;
    int side=dim(ctx,pad?R.dimen.feedback_pad_inset:R.dimen.feedback_phone_inset);
    int gap=dim(ctx,R.dimen.feedback_chip_gap);
    LinearLayout row=null;int used=0;
    for(Button chip:chips){
      chip.measure(View.MeasureSpec.makeMeasureSpec(width-2*side,View.MeasureSpec.AT_MOST),View.MeasureSpec.makeMeasureSpec(dim(ctx,R.dimen.feedback_chip_height),View.MeasureSpec.EXACTLY));
      int w=chip.getMeasuredWidth();
      if(row==null||used+gap+w>width-2*side){row=new LinearLayout(ctx);LinearLayout.LayoutParams rp=new LinearLayout.LayoutParams(-1,-2);if(reasons.getChildCount()>0)rp.topMargin=gap;reasons.addView(row,rp);used=0;}
      LinearLayout.LayoutParams lp=new LinearLayout.LayoutParams(w,dim(ctx,R.dimen.feedback_chip_height));if(used>0)lp.setMarginStart(gap);row.addView(chip,lp);used+=(used>0?gap:0)+w;
    }
    input.addTextChangedListener(new TextWatcher(){public void beforeTextChanged(CharSequence s,int start,int n,int after){}public void afterTextChanged(Editable s){}public void onTextChanged(CharSequence s,int start,int before,int n){int length=Character.codePointCount(s,0,s.length());boolean valid=length<=200;count.setText(length+"/200");count.setTextColor(ctx.getColor(valid?R.color.feedback_secondary:R.color.feedback_error));submit.setEnabled(valid);submit.setAlpha(valid?1f:.5f);}});
    submit.setOnClickListener(v->{submitted[0]=true;if(callback!=null)callback.onSubmit(selected[0],input.getText().toString());dialog.dismiss();});
    close.setOnClickListener(v->dialog.dismiss());
    dialog.setOnDismissListener(d->{if(!submitted[0]&&callback!=null)callback.onClose();});
    dialog.setContentView(panel);dialog.setCanceledOnTouchOutside(true);
    Window window=dialog.getWindow();
    window.setBackgroundDrawableResource(android.R.color.transparent);
    window.addFlags(WindowManager.LayoutParams.FLAG_DIM_BEHIND);
    WindowManager.LayoutParams attrs=window.getAttributes();
    attrs.dimAmount=dark?.70f:android.graphics.Color.alpha(ctx.getColor(R.color.feedback_sheet))/255f;
    attrs.gravity=pad?Gravity.CENTER:Gravity.BOTTOM;window.setAttributes(attrs);
    window.setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE|WindowManager.LayoutParams.SOFT_INPUT_STATE_ALWAYS_VISIBLE);
    dialog.show();
    if(!pad){
      panel.measure(View.MeasureSpec.makeMeasureSpec(width,View.MeasureSpec.EXACTLY),View.MeasureSpec.makeMeasureSpec(0,View.MeasureSpec.UNSPECIFIED));
      int cap=Math.round(ctx.getResources().getDisplayMetrics().heightPixels*.60f);
      int overflow=panel.getMeasuredHeight()-cap;
      if(overflow>0){android.view.ViewGroup.LayoutParams fieldSize=field.getLayoutParams();fieldSize.height=Math.max(dim(ctx,R.dimen.feedback_button_height),dim(ctx,R.dimen.feedback_field_phone)-overflow);field.setLayoutParams(fieldSize);}
    }
    window.setLayout(width,-2);input.requestFocus();
    input.post(()->((InputMethodManager)ctx.getSystemService(Context.INPUT_METHOD_SERVICE)).showSoftInput(input,InputMethodManager.SHOW_IMPLICIT));
    return dialog;
  }
  private static int dim(Context c,int id){return c.getResources().getDimensionPixelSize(id);}
  private static GradientDrawable shape(Context c,int color,int radius){GradientDrawable d=new GradientDrawable();d.setColor(c.getColor(color));d.setCornerRadius(dim(c,radius));return d;}
}
