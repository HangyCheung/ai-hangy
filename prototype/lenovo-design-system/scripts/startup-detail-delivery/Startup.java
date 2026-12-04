package @@PACKAGE@@;

import android.content.Context;
import android.graphics.*;
import android.graphics.drawable.*;
import android.text.TextUtils;
import android.view.Gravity;
import android.view.View;
import android.widget.*;

public final class Startup {
    private static final boolean RETURNING = @@RETURNING@@;
    private static final String[] NAMES = {@@NAMES@@};
    private static final int[] ICONS = {@@ICONS@@};
    private final Context c;
    @@APP_CALLBACK_FIELD@@
    private Startup(Context c@@APP_PARAM@@) { this.c = c; @@APP_ASSIGN@@ }

    /** Inflate the entry XML first. Call once; actions are implemented by the host. */
    public static void bind(View root, Runnable home, Runnable install@@APP_PARAM@@) {
        new Startup(root.getContext()@@APP_ARG@@).populate(root, home, install);
    }
    private int dp(float n) { return Math.round(n * c.getResources().getDisplayMetrics().density); }
    private int dim(int id) { return c.getResources().getDimensionPixelSize(id); }
    private int color(int id) { return c.getColor(id); }
    private GradientDrawable rounded(int color, int radius) {
        GradientDrawable d = new GradientDrawable();
        d.setColor(color); d.setCornerRadius(radius); return d;
    }
    private FrameLayout.LayoutParams at(int w, int h, int gravity, float x, float y) {
        FrameLayout.LayoutParams p = new FrameLayout.LayoutParams(w < 0 ? w : dp(w), h < 0 ? h : dp(h), gravity);
        if ((gravity & Gravity.HORIZONTAL_GRAVITY_MASK) == Gravity.RIGHT) p.rightMargin = dp(x); else p.leftMargin = dp(x);
        if ((gravity & Gravity.VERTICAL_GRAVITY_MASK) == Gravity.BOTTOM) p.bottomMargin = dp(y); else p.topMargin = dp(y);
        return p;
    }
    private LinearLayout column() {
        LinearLayout l = new LinearLayout(c); l.setOrientation(LinearLayout.VERTICAL); return l;
    }
    private TextView label(CharSequence s, int size, boolean bold, int color) {
        TextView t = new TextView(c);
        t.setText(s); t.setTextSize(size); t.setIncludeFontPadding(false);
        t.setTextColor(color);
        t.setTypeface(Typeface.create(bold ? "sans-serif-medium" : "sans-serif", Typeface.NORMAL));
        return t;
    }
    private void populate(View root, Runnable home, Runnable install) {
        FrameLayout page = (FrameLayout)root;
        page.setBackgroundColor(color(R.color.base));
        FrameLayout header = root.findViewById(R.id.delivery_title);
        FrameLayout.LayoutParams heroSize = new FrameLayout.LayoutParams(-1, dim(R.dimen.hero_height));
        header.addView(new Hero(), heroSize);
        LinearLayout copy = column();
        FrameLayout.LayoutParams textAt = at(-2,-2,Gravity.TOP|Gravity.LEFT,0,0);
        textAt.leftMargin = dim(R.dimen.copy_x); textAt.topMargin = dim(R.dimen.copy_y);
        copy.addView(label(c.getText(R.string.module_title),24,true,color(R.color.text_main)));
        TextView sub = label(c.getText(R.string.module_subtitle),14,false,color(R.color.text_sub));
        LinearLayout.LayoutParams subAt = new LinearLayout.LayoutParams(-2,-2);
        subAt.topMargin = dp(4); copy.addView(sub,subAt);
        header.addView(copy,textAt);

        LinearLayout groups = root.findViewById(R.id.delivery_content);
        int columns = c.getResources().getInteger(R.integer.app_columns);
        if (RETURNING) {
            group(groups,columns,0,12,"榜单卡多行应用集",false);
            group(groups,columns,0,12,"榜单卡多行应用集",true);
        } else if (columns == 4) {
            group(groups,columns,0,12,"热门应用推荐",false);
            group(groups,columns,12,12,"生活常用精选",true);
        } else {
            group(groups,columns,0,24,"热门应用推荐",false);
        }
        ScrollView scroll = root.findViewById(R.id.delivery_scroll);
        scroll.setClipToPadding(false);
        scroll.setPadding(0,0,0,dp(72)+dim(R.dimen.button_height));
        page.addView(new View(c) {
            final Paint paint = new Paint();
            @Override protected void onSizeChanged(int w, int h, int oldw, int oldh) {
                paint.setShader(new LinearGradient(0,h,0,0,new int[]{color(R.color.fade_end),
                    color(R.color.fade_mid),color(R.color.fade_start),color(R.color.fade_start)},
                    new float[]{0f,.31795f,.67788f,1f},Shader.TileMode.CLAMP));
            }
            @Override protected void onDraw(Canvas canvas) { canvas.drawRect(0,0,getWidth(),getHeight(),paint); }
        },at(-1,96,Gravity.BOTTOM,0,0));

        LinearLayout actions = new LinearLayout(c);
        actions.setGravity(Gravity.CENTER);
        TextView a = action("进入首页",false,home), b = action("一键安装（12个）",true,install);
        int height = dim(R.dimen.button_height);
        actions.addView(a,new LinearLayout.LayoutParams(dp(99),height));
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(dp(209),height);
        p.leftMargin = dp(12); actions.addView(b,p);
        page.addView(actions,at(-1,48,Gravity.BOTTOM,0,4));
    }
    private TextView action(String text, boolean primary, Runnable callback) {
        Button b = new Button(c,null,android.R.attr.borderlessButtonStyle);
        b.setAllCaps(false); b.setText(text); b.setTextSize(16); b.setGravity(Gravity.CENTER);
        b.setPadding(0,0,0,0); b.setMinHeight(0); b.setMinimumHeight(0);
        b.setTypeface(Typeface.create("sans-serif-medium",Typeface.NORMAL));
        b.setTextColor(color(primary ? R.color.accent_text : R.color.text_main));
        b.setBackgroundTintList(null);
        StateListDrawable states = new StateListDrawable();
        for (int state : new int[]{android.R.attr.state_pressed,android.R.attr.state_hovered,0}) {
            Drawable fill = primary ? rounded(color(state == 0 ? R.color.green : R.color.green_active),dp(999))
                : new LayerDrawable(new Drawable[]{rounded(color(R.color.base),dp(999)),
                  rounded(color(state == 0 ? R.color.fill : R.color.fill_active),dp(999))});
            states.addState(state == 0 ? new int[]{} : new int[]{state},fill);
        }
        b.setBackground(states);
        b.setOnClickListener(v -> { if (callback != null) callback.run(); });
        return b;
    }
    private void group(LinearLayout parent,int columns,int start,int count,String title,boolean after) {
        LinearLayout group = column();
        int margin = dim(R.dimen.group_margin), gap = dim(R.dimen.group_gap);
        LinearLayout.LayoutParams block = new LinearLayout.LayoutParams(-1,-2);
        block.setMargins(RETURNING ? margin : 0,RETURNING ? (after ? gap : 0) : gap,RETURNING ? margin : 0,0);
        if (RETURNING) {
            GradientDrawable d = rounded(color(R.color.list_card),dim(R.dimen.radius_card));
            d.setStroke(dp(1),color(R.color.line));
            group.setBackground(d); group.setPadding(0,gap,0,gap);
        }
        TextView heading = label(title,16,true,color(R.color.text_main));
        heading.setGravity(Gravity.CENTER_VERTICAL); heading.setPadding(RETURNING ? dp(12) : dim(R.dimen.heading_margin),0,dp(12),0);
        group.addView(heading,new LinearLayout.LayoutParams(-1,dp(40)));
        for (int row=0; row<count; row+=columns) {
            LinearLayout line = new LinearLayout(c);
            int gridPadding=RETURNING ? dp(12) : dim(R.dimen.grid_padding);
            line.setPadding(gridPadding,row==0 ? 0 : (RETURNING ? dp(8) : dim(R.dimen.grid_gap)),gridPadding,0);
            line.setClipChildren(false);
            for (int col=0; col<columns; col++) {
                int index = row+col;
                LinearLayout item = column();
                item.setPadding(0,dp(8),0,dp(8)); item.setGravity(Gravity.CENTER_HORIZONTAL);
                if (index < count) {
                    int size = RETURNING ? 50 : 56;
                    FrameLayout imageBox = new FrameLayout(c);
                    imageBox.setClipChildren(false); imageBox.setClipToPadding(false);
                    ImageView icon = new ImageView(c);
                    icon.setImageResource(ICONS[start+index]); icon.setScaleType(ImageView.ScaleType.CENTER_CROP);
                    icon.setBackground(rounded(color(R.color.fill),dim(R.dimen.radius_icon)));
                    icon.setClipToOutline(true);
                    imageBox.addView(icon,at(size,size,Gravity.TOP|Gravity.LEFT,0,0));
                    @@CHECK@@
                    item.addView(imageBox,new LinearLayout.LayoutParams(dp(size),dp(size)));
                    TextView name = label(NAMES[start+index],12,true,color(R.color.text_main));
                    name.setSingleLine(true); name.setEllipsize(TextUtils.TruncateAt.END); name.setGravity(Gravity.CENTER);
                    LinearLayout.LayoutParams nameAt = new LinearLayout.LayoutParams(-1,-2);
                    nameAt.topMargin = dp(8); item.addView(name,nameAt);
                    @@APP_ACTION@@
                }
                LinearLayout.LayoutParams itemAt = new LinearLayout.LayoutParams(0,-2,1f);
                if (!RETURNING && col>0) itemAt.leftMargin=dim(R.dimen.grid_gap);
                line.addView(item,itemAt);
            }
            group.addView(line,new LinearLayout.LayoutParams(-1,-2));
        }
        parent.addView(group,block);
    }
    private final class Hero extends View {
        final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG|Paint.FILTER_BITMAP_FLAG);
        final Drawable light = c.getDrawable(R.drawable.hero_light);
        final Drawable art = c.getDrawable(R.drawable.hero_art);
        final PorterDuffXfermode screen = new PorterDuffXfermode(PorterDuff.Mode.SCREEN);
        Shader gradient, fade;
        @@SHADOW_FIELD@@
        Hero() { super(c); }
        @Override protected void onSizeChanged(int w,int h,int ow,int oh) {
            float angle = (float)Math.toRadians(c.getResources().getInteger(R.integer.hero_angle)/1000f);
            float dx=(float)Math.sin(angle),dy=-(float)Math.cos(angle);
            float half=(Math.abs(dx)*w+Math.abs(dy)*h)/2f;
            gradient=new LinearGradient(w/2f-dx*half,h/2f-dy*half,w/2f+dx*half,h/2f+dy*half,
                new int[]{color(R.color.hero_blue),color(R.color.hero_pale)},new float[]{.21006f,.89768f},Shader.TileMode.CLAMP);
            fade=new LinearGradient(0,dp(103),0,h,color(R.color.fade_start),color(R.color.fade_end),Shader.TileMode.CLAMP);
        }
        @Override protected void onDraw(Canvas canvas) {
            int w=getWidth(),h=getHeight();
            int layer=canvas.saveLayer(0,0,w,h,null);
            p.setShader(gradient); canvas.drawRect(0,0,w,h,p); p.setShader(null);
            int blend=canvas.saveLayer(0,0,w,h,screenPaint());
            light.setBounds(0,0,dp(360),h); light.draw(canvas); canvas.restoreToCount(blend);
            int right=w-dim(R.dimen.art_right),x=right-dp(RETURNING?84:159),y=dp(RETURNING?10:38);
            @@SHADOW_DRAW@@
            art.setBounds(x,y,right,y+dp(RETURNING?142:87)); art.draw(canvas);
            p.setShader(fade); canvas.drawRect(0,dp(103),w,h,p); p.setShader(null);
            canvas.restoreToCount(layer);
        }
        private Paint screenPaint() { Paint result = new Paint(); result.setXfermode(screen); return result; }
    }
}
