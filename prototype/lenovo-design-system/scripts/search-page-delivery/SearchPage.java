package com.lenovo.delivery.searchpage;

import android.content.Context;
import android.graphics.BitmapFactory;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.text.Editable;
import android.text.TextWatcher;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.view.inputmethod.EditorInfo;
import android.view.inputmethod.InputMethodManager;
import android.widget.*;
import org.json.*;
import java.io.*;
import java.util.*;

/** Business content only. Host owns navigation, backend result types, legacy app-name resolution and IME insets. */
public final class SearchPage {
  public enum ResultType { DEFAULT, SCREENSHOTS, GAMES, ADX, DOWNLOAD_RECOMMENDATION, BANNER, EMPTY, MAINTENANCE, SENSITIVE }
  public enum MediaMode { NONE, PORTRAIT, LANDSCAPE, VIDEO_LANDSCAPE, VIDEO_PORTRAIT }
  public interface Host {
    void onSubmit(String query);
    void onClose();
    void onFeedback(String query, ResultType type);
    void onOpenApp(App app);
    void onInstall(App app);
    void onPlay(App app);
    void onReserve(App app);
    void onChannel(int index);
    void onDownload();
  }
  public static final class App {
    public final String id,name,info,description,iconAsset;
    public App(String id,String name,String info,String description,String iconAsset){this.id=id;this.name=name;this.info=info;this.description=description;this.iconAsset=iconAsset;}
  }
  private final Context c;
  private final Host host;
  private final View root;
  private final EditText input;
  private final ImageButton clear,action,exit;
  private final LinearLayout rows,menus,header;
  private final TextView resultTitle;
  private final FrameLayout field;
  private final ScrollView scroll;
  private final boolean landscape,pad;
  private List<App> apps=new ArrayList<>(),games=new ArrayList<>();
  private final Set<Integer> recommendations=new HashSet<>();
  private boolean entry,results,changing;
  private String submitted="",legacyName="";
  private ResultType resultType=ResultType.DEFAULT;
  private MediaMode screenshotMode=MediaMode.PORTRAIT,adxMode=MediaMode.NONE;
  public SearchPage(Context context,ViewGroup parent,Host host){
    this.c=context;this.host=host;
    pad=c.getResources().getBoolean(R.bool.search_is_pad);landscape=c.getResources().getBoolean(R.bool.search_is_landscape);
    root=LayoutInflater.from(c).inflate(R.layout.lenovo_v2_search_page,parent,false);
    ((ViewGroup)root.findViewById(R.id.delivery_title_slot)).addView(LayoutInflater.from(c).inflate(R.layout.lenovo_search_page_header,null));
    input=root.findViewById(R.id.search_input);clear=root.findViewById(R.id.search_clear);action=root.findViewById(R.id.search_action);exit=root.findViewById(R.id.search_exit);
    field=root.findViewById(R.id.search_field);header=root.findViewById(R.id.search_header);menus=root.findViewById(R.id.search_menus);rows=root.findViewById(R.id.search_rows);scroll=root.findViewById(R.id.search_scroll);
    resultTitle=root.findViewById(R.id.search_result_title);
    action.setScaleType(ImageView.ScaleType.CENTER);exit.setScaleType(ImageView.ScaleType.CENTER);clear.setScaleType(ImageView.ScaleType.CENTER);
    clear.setImageTintList(android.content.res.ColorStateList.valueOf(color(R.color.ui_basic_text_4)));
    input.addTextChangedListener(new TextWatcher(){public void beforeTextChanged(CharSequence s,int a,int n,int f){}public void afterTextChanged(Editable e){}public void onTextChanged(CharSequence s,int a,int b,int n){if(changing)return;results=false;entry=false;recommendations.clear();refresh();}});
    input.setOnClickListener(v->{if(entry||results){entry=false;results=false;setText(submitted.isEmpty()?input.getText().toString():submitted);refresh();keyboard(true);}});
    input.setOnEditorActionListener((v,id,event)->{if(id==EditorInfo.IME_ACTION_SEARCH){submit();return true;}return false;});
    clear.setOnClickListener(v->{entry=false;results=false;setText("");refresh();keyboard(true);});
    action.setOnClickListener(v->{if(entry){if(host!=null)host.onDownload();}else if(input.length()>0)submit();});
    exit.setOnClickListener(v->{setText("");submitted="";keyboard(false);if(host!=null)host.onClose();});
    setChannelMenus(new String[]{"探索","精选","排行","分类"},0);refresh();
  }
  public View view(){return root;}
  public void setData(List<App> applications,List<App> gameApps){apps=new ArrayList<>(applications);games=new ArrayList<>(gameApps);refresh();}
  /** A source-channel preview, with 344dp landscape field; host renders its own channel body. */
  public void showEntry(){entry=true;results=false;setText("");keyboard(false);refresh();}
  public void open(){entry=false;results=false;refresh();keyboard(true);}
  /** Backend chooses type. legacyResolvedAppName must use the existing production name-resolution logic. */
  public void showResults(String query,ResultType type,String legacyResolvedAppName){submitted=query;resultType=type;legacyName=legacyResolvedAppName==null?"":legacyResolvedAppName;entry=false;results=true;setText(query);recommendations.clear();keyboard(false);refresh();}
  public void setScreenshotMode(MediaMode mode){screenshotMode=mode;refresh();}
  public void setAdxMode(MediaMode mode){adxMode=mode;refresh();}
  public void setChannelMenus(String[] labels,int selected){menus.removeAllViews();for(int i=0;i<labels.length;i++){final int n=i;TextView t=text(labels[i],R.dimen.size_title_16,i==selected?R.color.ui_basic_text_1:R.color.ui_basic_text_2);t.setPadding(d(R.dimen.size_12),0,d(R.dimen.size_12),0);t.setOnClickListener(v->{keyboard(false);if(host!=null)host.onChannel(n);});menus.addView(t,new LinearLayout.LayoutParams(-2,-1));}}
  /** Call after host window insets / IME changes. Bottom inset is excluded from content; tail always adds h_l1. */
  public void setBottomInset(int pixels){scroll.setPadding(scroll.getPaddingLeft(),0,scroll.getPaddingRight(),pixels+d(R.dimen.h_l1));}
  private void setText(String value){changing=true;input.setText(value);input.setSelection(input.length());changing=false;}
  private void submit(){String q=input.getText().toString().trim();if(q.isEmpty())return;submitted=q;entry=false;results=true;setText(q);recommendations.clear();refresh();keyboard(false);if(host!=null)host.onSubmit(q);}
  private void keyboard(boolean show){input.setFocusableInTouchMode(true);if(show){input.requestFocus();input.post(()->((InputMethodManager)c.getSystemService(Context.INPUT_METHOD_SERVICE)).showSoftInput(input,InputMethodManager.SHOW_IMPLICIT));}else{((InputMethodManager)c.getSystemService(Context.INPUT_METHOD_SERVICE)).hideSoftInputFromWindow(input.getWindowToken(),0);input.clearFocus();}}
  private void refresh(){
    boolean floating=landscape&&!results&&!entry;int actionSize=d(R.dimen.size_40),gap=d(R.dimen.spacing_list_item_gap_pad);
    boolean landscapeResult=landscape&&results;
    menus.setVisibility(landscape&&!results?View.VISIBLE:View.GONE);
    resultTitle.setVisibility(landscapeResult?View.VISIBLE:View.GONE);
    action.setVisibility(landscapeResult?View.GONE:View.VISIBLE);
    LinearLayout.LayoutParams fp=(LinearLayout.LayoutParams)field.getLayoutParams();
    fp.weight=landscape?0:1;
    fp.width=landscape?d(R.dimen.search_float_width)-(floating?2:1)*(actionSize+gap):0;
    field.setLayoutParams(fp);
    exit.setVisibility(entry?View.GONE:View.VISIBLE);clear.setVisibility(!entry&&input.length()>0?View.VISIBLE:View.GONE);
    action.setImageResource(entry?R.drawable.search_download:input.length()==0&&!results?R.drawable.search_voice:R.drawable.search_submit);
    action.setContentDescription(c.getString(input.length()==0&&!results?R.string.search_voice:R.string.search_submit));
    input.setHint(R.string.search_hint);
    input.setTextColor(color(R.color.ui_basic_text_1));input.setShowSoftInputOnFocus(!entry&&!results);
    FrameLayout.LayoutParams sp=(FrameLayout.LayoutParams)scroll.getLayoutParams();sp.width=floating?d(R.dimen.search_float_width):-1;sp.height=-1;sp.gravity=floating?Gravity.END|Gravity.TOP:Gravity.TOP;sp.topMargin=d(R.dimen.size_56)+(floating?d(R.dimen.size_8):0);sp.rightMargin=floating?d(R.dimen.spacing_screen_margin_pad):0;sp.bottomMargin=floating?d(R.dimen.spacing_screen_margin_pad):0;scroll.setLayoutParams(sp);rows.setGravity(Gravity.NO_GRAVITY);
    scroll.setBackgroundResource(floating?R.drawable.search_panel:android.R.color.transparent);scroll.setClipToOutline(floating);setBottomInset(0);rows.removeAllViews();
    if(entry)return;
    if(results&&(resultType==ResultType.EMPTY||resultType==ResultType.MAINTENANCE||resultType==ResultType.SENSITIVE)){empty();return;}
    List<App> list=ordered(input.getText().toString());
    if(!results){if(input.length()==0){hotSearch(list);return;}int count=pad&&!landscape?6:3;for(int i=0;i<Math.min(count,list.size());i++)rows.addView(appRow(list.get(i),false,0,false));for(int i=0;i<Math.min(6,list.size());i++){final App a=list.get(i);TextView t=text(a.name,R.dimen.size_title_16,R.color.ui_basic_text_1);t.setPadding(d(R.dimen.size_12),0,0,0);t.setOnClickListener(v->{setText(a.name);submit();});rows.addView(t,new LinearLayout.LayoutParams(-1,d(R.dimen.size_40)));}return;}
    List<App> result=new ArrayList<>(list);if(result.size()>1){int at=0;for(int i=0;i<result.size();i++)if(result.get(i).name.equalsIgnoreCase(submitted)){at=i;break;}App target=result.remove(at);result.add(1,target);}
    if(resultType==ResultType.GAMES&&!games.isEmpty()){result.add(Math.min(2,result.size()),games.get(0));result.add(Math.min(3,result.size()),games.get(Math.min(1,games.size()-1)));}
    int columns=c.getResources().getInteger(R.integer.search_columns);int side=d(pad?R.dimen.spacing_app_grid_padding_pad:R.dimen.spacing_app_grid_padding_phone);rows.setPadding(side,0,side,0);
    if(resultType==ResultType.BANNER){ImageView b=image("search/banner.webp");b.setAdjustViewBounds(true);rows.addView(b,new LinearLayout.LayoutParams(-1,2*d(R.dimen.size_40)));}
    for(int i=0;i<Math.min(30,result.size());i+=columns){final int rowIndex=i/columns;LinearLayout line=new LinearLayout(c);for(int j=i;j<Math.min(i+columns,result.size());j++){App a=result.get(j);View row=appRow(a,true,rowIndex,j==1);line.addView(row,new LinearLayout.LayoutParams(0,2*d(R.dimen.size_40),1));}for(int n=line.getChildCount();n<columns;n++)line.addView(new View(c),new LinearLayout.LayoutParams(0,2*d(R.dimen.size_40),1));
      if(i==0&&resultType==ResultType.ADX){LinearLayout card=vertical();GradientDrawable bg=new GradientDrawable(GradientDrawable.Orientation.LEFT_RIGHT,new int[]{color(R.color.functional_orange_2),color(R.color.functional_graphite_1)});bg.setCornerRadius(d(R.dimen.r_l1));card.setBackground(bg);card.addView(line);if(!pad&&adxMode!=MediaMode.NONE)card.addView(media(adxMode));rows.addView(card);}else rows.addView(line);
      if(!pad&&i==1&&resultType==ResultType.SCREENSHOTS)rows.addView(media(screenshotMode));
      if((i==0&&resultType==ResultType.DOWNLOAD_RECOMMENDATION)||recommendations.contains(rowIndex))rows.addView(recommendation());
    }
  }
  private List<App> ordered(String q){List<App> result=new ArrayList<>(apps);String term=q.toLowerCase(Locale.ROOT);Collections.sort(result,(a,b)->Integer.compare(a.name.toLowerCase(Locale.ROOT).contains(term)?0:1,b.name.toLowerCase(Locale.ROOT).contains(term)?0:1));return result;}
  private View appRow(App app,boolean result,int rowIndex,boolean match){
    LinearLayout row=new LinearLayout(c);row.setGravity(Gravity.CENTER_VERTICAL);row.setPadding(d(R.dimen.size_12),d(R.dimen.size_8),d(R.dimen.size_12),d(R.dimen.size_8));
    ImageView icon=image(app.iconAsset);GradientDrawable clip=new GradientDrawable();clip.setColor(color(R.color.ui_basic_bg_base_3));clip.setCornerRadius(d(resultType==ResultType.GAMES&&games.indexOf(app)==0?R.dimen.r_full:R.dimen.r_m2));icon.setBackground(clip);icon.setClipToOutline(true);row.addView(icon,new LinearLayout.LayoutParams(d(R.dimen.size_50),d(R.dimen.size_50)));
    LinearLayout body=vertical();body.setPadding(d(R.dimen.size_12),0,d(R.dimen.size_8),0);TextView title=text(app.name,R.dimen.size_title_16,match?R.color.functional_green_6:R.color.ui_basic_text_1);title.setSingleLine(true);title.setEllipsize(android.text.TextUtils.TruncateAt.END);body.addView(title);boolean promoted=result&&resultType==ResultType.ADX&&rowIndex==0;body.addView(text((promoted?"推广｜":"")+app.info,R.dimen.size_subtitle_12,R.color.ui_basic_text_2));if(result){TextView desc=text(app.description,R.dimen.size_subtitle_12,R.color.ui_basic_text_2);desc.setSingleLine(true);desc.setEllipsize(android.text.TextUtils.TruncateAt.END);body.addView(desc);}row.addView(body,new LinearLayout.LayoutParams(0,-2,1));
    boolean game=resultType==ResultType.GAMES&&games.contains(app),play=game&&games.indexOf(app)==0;
    Button button=button(game?(play?"秒玩":"预约"):"安装",promoted);if(game)button.setTextColor(color(play?R.color.functional_blue_6:R.color.functional_green_6));button.setOnClickListener(v->{if(host!=null){if(play)host.onPlay(app);else if(game)host.onReserve(app);else host.onInstall(app);}if(!game&&result){recommendations.add(rowIndex);refresh();}});row.addView(button,new LinearLayout.LayoutParams(d(R.dimen.mw_button_m3),d(R.dimen.h_m2)));row.setOnClickListener(v->{if(host!=null)host.onOpenApp(app);});
    return row;
  }
  private void empty(){rows.setPadding(d(R.dimen.size_16),d(R.dimen.size_40),d(R.dimen.size_16),d(R.dimen.h_l1));rows.setGravity(Gravity.CENTER);TextView title=text(c.getString(R.string.search_missing),R.dimen.size_title_16,R.color.ui_basic_text_1);title.setTypeface(null,Typeface.BOLD);rows.addView(title);String copy=resultType==ResultType.SENSITIVE?c.getString(R.string.search_sensitive):resultType==ResultType.MAINTENANCE?c.getString(R.string.search_maintenance,legacyName):submitted.isEmpty()?c.getString(R.string.search_try_other):c.getString(R.string.search_empty,submitted);TextView desc=text(copy,R.dimen.size_subtitle_12,R.color.ui_basic_text_2);desc.setGravity(Gravity.CENTER);desc.setPadding(0,d(R.dimen.size_12),0,d(R.dimen.size_20));rows.addView(desc);Button b=button(c.getString(R.string.search_feedback),false);b.setOnClickListener(v->{if(host!=null)host.onFeedback(submitted,resultType);});rows.addView(b);}
  private View media(MediaMode mode){HorizontalScrollView scroll=new HorizontalScrollView(c);LinearLayout track=new LinearLayout(c);scroll.addView(track);boolean portrait=mode==MediaMode.PORTRAIT||mode==MediaMode.VIDEO_PORTRAIT,video=mode==MediaMode.VIDEO_LANDSCAPE||mode==MediaMode.VIDEO_PORTRAIT;int width=c.getResources().getDisplayMetrics().widthPixels-2*d(R.dimen.size_16),height=Math.round(width*9f/16f);for(int i=0;i<(video?6:5);i++){FrameLayout card=new FrameLayout(c);boolean cover=video&&i==0;ImageView img=image("search/"+(cover?"video":portrait?"portrait":"landscape")+".webp");card.addView(img,new FrameLayout.LayoutParams(-1,-1));if(cover){TextView play=text("▶",R.dimen.size_26,R.color.on_accent_default);play.setGravity(Gravity.CENTER);card.addView(play,new FrameLayout.LayoutParams(-1,-1));}LinearLayout.LayoutParams lp=new LinearLayout.LayoutParams(!video&&portrait?Math.round(width*0.317f):width,height);lp.setMarginEnd(d(R.dimen.size_8));track.addView(card,lp);}return scroll;}
  private View recommendation(){LinearLayout card=vertical();card.setBackgroundResource(R.drawable.search_panel);card.setPadding(d(R.dimen.size_8),0,d(R.dimen.size_8),d(R.dimen.size_8));card.addView(text(c.getString(R.string.search_recommend),R.dimen.size_subtitle_12,R.color.ui_basic_text_1),new LinearLayout.LayoutParams(-1,d(R.dimen.size_40)));HorizontalScrollView scroll=new HorizontalScrollView(c);LinearLayout track=new LinearLayout(c);scroll.addView(track);int n=landscape?12:pad?8:4,width=Math.round((c.getResources().getDisplayMetrics().widthPixels-2*d(R.dimen.search_side)-d(R.dimen.size_8))/(float)n);for(int i=0;i<Math.min(apps.size(),n+1);i++){App a=apps.get(i);LinearLayout item=vertical();item.setGravity(Gravity.CENTER);item.addView(image(a.iconAsset),new LinearLayout.LayoutParams(d(R.dimen.size_50),d(R.dimen.size_50)));TextView name=text(a.name,R.dimen.size_subtitle_12,R.color.ui_basic_text_1);name.setSingleLine(true);item.addView(name);item.setOnClickListener(v->{if(host!=null)host.onOpenApp(a);});track.addView(item,new LinearLayout.LayoutParams(width,-2));}card.addView(scroll);return card;}
  private void hotSearch(List<App> list){rows.setGravity(Gravity.NO_GRAVITY);rows.setPadding(d(R.dimen.size_16),0,d(R.dimen.size_16),0);rows.addView(text("热搜精选",R.dimen.size_subtitle_12,R.color.ui_basic_text_2),new LinearLayout.LayoutParams(-1,d(R.dimen.size_40)));HorizontalScrollView h=new HorizontalScrollView(c);LinearLayout track=new LinearLayout(c);h.addView(track);for(int i=0;i<Math.min(14,list.size());i++){LinearLayout column=vertical();for(int j=i;j<Math.min(i+15,list.size());j+=14){App a=list.get(j);LinearLayout cell=vertical();cell.setGravity(Gravity.CENTER);cell.setPadding(d(R.dimen.size_8),d(R.dimen.size_8),d(R.dimen.size_8),d(R.dimen.size_8));cell.addView(image(a.iconAsset),new LinearLayout.LayoutParams(d(R.dimen.size_50),d(R.dimen.size_50)));TextView label=text(a.name,R.dimen.size_subtitle_12,R.color.ui_basic_text_1);label.setSingleLine(true);cell.addView(label);Button b=button("安装",false);b.setOnClickListener(v->{if(host!=null)host.onInstall(a);});cell.addView(b);column.addView(cell,new LinearLayout.LayoutParams(2*d(R.dimen.size_40),-2));}track.addView(column);}rows.addView(h);LinearLayout ranks=new LinearLayout(c);for(int col=0;col<2;col++){LinearLayout card=vertical();card.setPadding(d(R.dimen.size_12),d(R.dimen.size_16),d(R.dimen.size_12),0);card.setBackgroundResource(R.drawable.search_panel);card.addView(text(col==0?"应用榜":"游戏榜",R.dimen.size_title_16,R.color.ui_basic_text_1));List<App> data=col==0?apps:games;for(int i=0;i<Math.min(7,data.size());i++)card.addView(text((i+1)+"  "+data.get(i).name,R.dimen.size_subtitle_12,R.color.ui_basic_text_1),new LinearLayout.LayoutParams(-1,d(R.dimen.size_40)));ranks.addView(card,new LinearLayout.LayoutParams(0,-2,1));}rows.addView(ranks);}
  private LinearLayout vertical(){LinearLayout v=new LinearLayout(c);v.setOrientation(LinearLayout.VERTICAL);return v;}
  private TextView text(String value,int size,int tint){TextView t=new TextView(c);t.setText(value);t.setTextSize(TypedValue.COMPLEX_UNIT_PX,d(size));t.setTextColor(color(tint));t.setGravity(Gravity.CENTER_VERTICAL);return t;}
  private Button button(String label,boolean green){Button b=new Button(c);b.setText(label);b.setAllCaps(false);b.setMinHeight(0);b.setMinimumHeight(0);b.setMinWidth(0);b.setMinimumWidth(0);b.setPadding(d(R.dimen.size_12),0,d(R.dimen.size_12),0);b.setTextSize(TypedValue.COMPLEX_UNIT_PX,d(R.dimen.size_button_14));b.setTextColor(color(green?R.color.on_accent_default:R.color.functional_green_6));b.setBackgroundResource(green?R.drawable.search_green:R.drawable.search_button);return b;}
  private ImageView image(String asset){ImageView image=new ImageView(c);image.setScaleType(ImageView.ScaleType.CENTER_CROP);try(InputStream in=c.getAssets().open(asset)){image.setImageBitmap(BitmapFactory.decodeStream(in));}catch(IOException e){throw new IllegalArgumentException("Missing search asset "+asset,e);}return image;}
  private int d(int id){return c.getResources().getDimensionPixelSize(id);}
  private int color(int id){return c.getResources().getColor(id,c.getTheme());}
  private static String formatCount(double n){return n>=100000000?String.format(Locale.ROOT,"%.1f亿",n/100000000):n>=10000?String.format(Locale.ROOT,"%.1f万",n/10000):String.format(Locale.ROOT,"%.0f",n);}
  public static List<App> sample(Context c,boolean games){try(InputStream in=c.getAssets().open("search/apps.json")){ByteArrayOutputStream bytes=new ByteArrayOutputStream();byte[] b=new byte[4096];int n;while((n=in.read(b))!=-1)bytes.write(b,0,n);JSONArray a=new JSONObject(bytes.toString("UTF-8")).getJSONArray(games?"game":"app");List<App> result=new ArrayList<>();for(int i=0;i<a.length();i++){JSONObject r=a.getJSONObject(i);result.add(new App(r.optString("appId"),r.optString("name"),formatCount(r.optDouble("installCount"))+"次安装 · "+String.format(Locale.ROOT,"%.1fMB",r.optDouble("sizeBytes")/1048576d),r.optString("tagline",r.optString("description")).split("\n")[0],r.optString("iconAsset")));}return result;}catch(IOException|JSONException e){throw new IllegalStateException(e);}}
}
