package @@PACKAGE@@;

import android.content.Context;
import android.graphics.*;
import android.graphics.drawable.GradientDrawable;
import android.view.*;
import android.widget.*;

/** Add to the same frame as the measured More button. No storage or routing. */
public final class DetailNotice extends FrameLayout implements ViewTreeObserver.OnPreDrawListener {
    private final FrameLayout host;
    private final View anchor;
    private final Runnable closed;
    private final int originalAccessibility;
    private final LinearLayout card;
    private static final float[][] DASHES={{1,1.88889f},{5.44444f,7.22222f},{10.7778f,12.5556f},{16.1111f,17}};
    private final Path mask = new Path();
    private final Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final int[] anchorPos = new int[2], hostPos = new int[2];
    private float x, y, radius;
    private int bottom, right;
    private boolean measured;
    private ViewTreeObserver observer;

    public static DetailNotice show(FrameLayout host, View more, Runnable onClosed) {
        DetailNotice n = new DetailNotice(host, more, onClosed);
        host.addView(n,new FrameLayout.LayoutParams(-1,-1));
        n.bringToFront(); n.requestFocus();
        return n;
    }
    private DetailNotice(FrameLayout host, View anchor, Runnable closed) {
        super(host.getContext());
        this.host = host; this.anchor = anchor; this.closed = closed;
        originalAccessibility = anchor.getImportantForAccessibility();
        anchor.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS);
        setWillNotDraw(false); setClickable(true); setFocusableInTouchMode(true);
        setAccessibilityPaneTitle("搬家了");
        Context c = getContext();
        card = new LinearLayout(c); card.setOrientation(LinearLayout.VERTICAL);
        card.setPadding(dp(16),dp(16),dp(16),dp(16));
        card.setBackground(round(R.color.card,dp(20)));
        card.setClickable(true);
        LinearLayout copy = new LinearLayout(c); copy.setOrientation(LinearLayout.VERTICAL);
        copy.setPadding(dp(8),dp(8),dp(8),dp(8));
        TextView title = label("搬家了",20,true), text = label("收藏、分享、意见反馈搬到这里了",14,false);
        title.setLineHeight(dp(24)); text.setLineHeight(dp(21));
        copy.addView(title);
        LinearLayout.LayoutParams body = new LinearLayout.LayoutParams(-1,-2);
        body.topMargin = dp(4); copy.addView(text,body);
        card.addView(copy);
        Button ok = new Button(c,null,android.R.attr.borderlessButtonStyle);
        ok.setText("知道了"); ok.setTextSize(14); ok.setTextColor(c.getColor(R.color.accent_text));
        ok.setPadding(0,0,0,0); ok.setAllCaps(false);
        ok.setBackgroundTintList(null);
        android.graphics.drawable.StateListDrawable button = new android.graphics.drawable.StateListDrawable();
        button.addState(new int[]{android.R.attr.state_pressed},round(R.color.green_active,dp(999)));
        button.addState(new int[]{android.R.attr.state_hovered},round(R.color.green_active,dp(999)));
        button.addState(new int[]{},round(R.color.green,dp(999)));
        ok.setBackground(button);
        ok.setOnClickListener(v -> dismiss());
        LinearLayout.LayoutParams action = new LinearLayout.LayoutParams(dp(66),dp(32));
        action.gravity = Gravity.RIGHT; action.topMargin = dp(8); card.addView(ok,action);
        addView(card,new FrameLayout.LayoutParams(dp(258),-2));
        card.setVisibility(INVISIBLE);
    }
    public void dismiss() {
        if (getParent() == host) {
            host.removeView(this);
            anchor.requestFocus();
            if (closed != null) closed.run();
        }
    }
    private int dp(float d) { return Math.round(d * getResources().getDisplayMetrics().density); }
    private GradientDrawable round(int color, int radius) {
        GradientDrawable d = new GradientDrawable();
        d.setColor(getContext().getColor(color)); d.setCornerRadius(radius); return d;
    }
    private TextView label(String value, int size, boolean bold) {
        TextView t = new TextView(getContext()); t.setText(value); t.setTextSize(size);
        t.setTextColor(getContext().getColor(R.color.text_main)); t.setIncludeFontPadding(false);
        t.setTypeface(Typeface.create(bold ? "sans-serif-medium" : "sans-serif",Typeface.NORMAL));
        return t;
    }
    @Override protected void onAttachedToWindow() {
        super.onAttachedToWindow();
        observer = getViewTreeObserver(); observer.addOnPreDrawListener(this);
    }
    @Override protected void onDetachedFromWindow() {
        if (observer != null && observer.isAlive()) observer.removeOnPreDrawListener(this);
        anchor.setImportantForAccessibility(originalAccessibility);
        super.onDetachedFromWindow();
    }
    @Override public boolean onPreDraw() {
        if (getWidth()==0 || !anchor.isShown() || anchor.getWidth()==0) {
            measured=false; card.setVisibility(INVISIBLE); invalidate(); return true;
        }
        getLocationInWindow(hostPos); anchor.getLocationInWindow(anchorPos);
        int left=anchorPos[0]-hostPos[0], top=anchorPos[1]-hostPos[1];
        x=left+anchor.getWidth()/2f; y=top+anchor.getHeight()/2f;
        radius=Math.max(anchor.getWidth(),anchor.getHeight())/2f;
        bottom=top+anchor.getHeight(); right=Math.max(0,getWidth()-left-anchor.getWidth());
        right=Math.min(right,Math.max(0,getWidth()-dp(8)-1));
        FrameLayout.LayoutParams p=(FrameLayout.LayoutParams)card.getLayoutParams();
        int width=Math.min(dp(258),Math.max(1,getWidth()-right-dp(8)));
        int cardTop=bottom+dp(28);
        boolean changed=!measured || p.width!=width || p.rightMargin!=right || p.topMargin!=cardTop;
        if (changed) {
            p.gravity=Gravity.TOP|Gravity.RIGHT; p.topMargin=cardTop; p.rightMargin=right; p.width=width;
            card.setLayoutParams(p); card.setVisibility(VISIBLE);
        }
        measured=true;
        if (changed || x!=lastX || y!=lastY || radius!=lastRadius) invalidate();
        lastX=x; lastY=y; lastRadius=radius;
        return !changed;
    }
    private float lastX, lastY, lastRadius;
    @Override protected void onDraw(Canvas canvas) {
        if (!measured) return;
        mask.reset(); mask.setFillType(Path.FillType.EVEN_ODD);
        mask.addRect(0,0,getWidth(),getHeight(),Path.Direction.CW);
        mask.addCircle(x,y,radius,Path.Direction.CW);
        paint.setColor(getContext().getColor(R.color.scrim)); paint.setStyle(Paint.Style.FILL);
        canvas.drawPath(mask,paint);
        paint.setColor(getContext().getColor(R.color.connector));
        paint.setStrokeWidth(dp(2)); paint.setStrokeCap(Paint.Cap.ROUND);
        float t=bottom+dp(5);
        float density=getResources().getDisplayMetrics().density;
        for (float[] span : DASHES) {
            canvas.drawLine(x,t+span[0]*density,x,t+span[1]*density,paint);
        }
    }
    @Override public boolean dispatchKeyEvent(KeyEvent event) {
        if (event.getKeyCode()==KeyEvent.KEYCODE_ESCAPE) {
            if (event.getAction()==KeyEvent.ACTION_UP) dismiss();
            return true;
        }
        return super.dispatchKeyEvent(event);
    }
}
