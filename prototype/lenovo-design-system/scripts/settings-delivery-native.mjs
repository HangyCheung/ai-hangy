import { SCREENS } from '../src/screens/index.js';
import fs from 'node:fs';
import path from 'node:path';

export const settingsPages = [
 ['settings','设置','6159:110489 / 6159:110522 / 6159:110556'],
 ['privacy-modes','隐私与模式','312:67380'],
 ['about','关于我们','312:67380'],
 ['contact-info','联系信息','312:67380'],
 ['desktop-widgets','添加桌面小部件','6195:221940 / 6195:221944'],
].map(([screen,name,nodes])=>({id:'settings_'+screen.replaceAll('-','_'),name,screen,namespace:'com.lenovo.'+screen.replaceAll('-',''),binder:'SettingsModuleBinder.kt',project:screen,figma:nodes.split(' / '),states:screen==='privacy-modes'?['full','basic','confirm-full','confirm-basic','withdraw-confirm']:screen==='settings'?['default','preference-on','preference-off','cache-cleared']:screen==='desktop-widgets'?['default','shuffled']:['default'],settingsModule:true}));


export const settingsDeliveries=[{id:'v2_settings',name:'设置',screen:'settings',namespace:'com.lenovo.settings',binder:'SettingsModuleBinder.kt',project:'settings',figma:[...new Set(settingsPages.flatMap(p=>p.figma))],states:[...new Set(settingsPages.flatMap(p=>p.states))],settingsModule:true,pages:settingsPages}];

export async function buildSettingsBundle(options){
 const results=[];
 for(const page of settingsPages)results.push(await buildSettingsNative({...options,config:{...page,namespace:options.config.namespace}}));
 const layouts=settingsPages.map(p=>'lenovo_'+p.id+'_content');
 const names=['SettingsPageBinder','PrivacyPageBinder','AboutPageBinder','ContactPageBinder','WidgetsPageBinder'];
 const children=results.map((r,i)=>r.code.replace('class SettingsModuleBinder(', 'private class '+names[i]+'(')).join('\n');
 options.layout('lenovo_v2_settings_content',`<FrameLayout ${options.ns} android:id="@+id/settingsPageHost" android:layout_width="match_parent" android:layout_height="match_parent"/>`);
 const controller=`class SettingsModuleBinder(private val root:View,private val onNavigate:(String)->Unit,private val onPreference:(String,Boolean)->Unit = {_,_->},private val onPageChange:(String,String)->Unit = {_,_->}){
 private val history=mutableListOf("settings")
 init{render()}
 fun openPage(id:String){if(id !in pages){onNavigate(id);return};if(history.last()!=id){history.add(id);render()}}
 fun goBack():Boolean{if(history.size<=1)return false;history.removeAt(history.lastIndex);render();return true}
 private fun render(){val id=history.last();val host=root.findViewById<FrameLayout>(R.id.settingsPageHost);host.removeAllViews();val layout=when(id){${settingsPages.map((p,i)=>JSON.stringify(p.screen)+'->R.layout.'+layouts[i]).join(';')};else->return};val page=LayoutInflater.from(root.context).inflate(layout,host,false);host.addView(page)
 when(id){${settingsPages.map((p,i)=>JSON.stringify(p.screen)+'->'+names[i]+'(page,{target->openPage(target)},onPreference)').join(';')}}
 onPageChange(id,when(id){${settingsPages.map(p=>JSON.stringify(p.screen)+'->'+JSON.stringify(p.name)).join(';')};else->id})
 }
 companion object{val pages=listOf(${settingsPages.map(p=>JSON.stringify(p.screen)).join(',')})}
}
`;
 return {code:children+'\n'+controller,extraAssets:results.flatMap(r=>r.extraAssets),pages:settingsPages.map((p,i)=>({id:p.screen,name:p.name,androidLayout:'android/res/layout/'+layouts[i]+'.xml',states:p.states,parent:p.screen==='contact-info'?'about':p.screen==='settings'?null:'settings'})),contract:'SettingsModuleBinder(root,onNavigate,onPreference,onPageChange)为唯一原生入口。包内含设置、隐私与模式、关于我们、联系信息、添加桌面小部件五页，共用资源、namespace及AAR。openPage(id)处理包内导航，goBack()返回true表示已退回上页，false表示应交宿主退出设置模块；onPageChange返回页面ID与标题供宿主标题栏使用。跨模块和系统请求才进入onNavigate。'+results[0].contract};
}

export async function buildSettingsNative({config,root,layout,write,raster,text,button,ns,match,wrap,imports}) {
 const {screen,id}=config;
 const bands=SCREENS.find(s=>s.id===screen).bands;
 const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
 const ks=s=>JSON.stringify(s).replaceAll('$','\\$');
 const xml=s=>'<?xml version="1.0" encoding="utf-8"?>\n'+s;
 let content='',bind=[],members='',assets=[];
 const row=(entry,index)=>{
  const key='settingRow'+index;
  const trailing=entry.toggle?`<FrameLayout android:id="@+id/${key}Toggle" android:layout_width="@dimen/delivery_switch_width" android:layout_height="@dimen/size_24" android:clickable="true" android:focusable="true" android:contentDescription="${esc(entry.title)}"><include android:id="@+id/${key}On" layout="@layout/lenovo_switch_on"/><include android:id="@+id/${key}Off" layout="@layout/lenovo_switch_off" android:visibility="gone"/></FrameLayout>`:entry.buttonLabel?button(entry.buttonLabel,key+'Button'):`<LinearLayout ${wrap} android:gravity="center_vertical">${entry.copy?text(entry.copy,'','DeliverySecondary'):''}${entry.trailing?'<ImageView android:layout_width="@dimen/size_16" android:layout_height="@dimen/size_16" android:src="@drawable/ic_chevron_right_outline" android:contentDescription="@null"/>':''}</LinearLayout>`;
  if(entry.toggle)bind.push(`root.findViewById<View>(R.id.${key}Toggle).apply{isSelected=prefs.getBoolean(${ks(entry.title)},true);fun showState(){findViewById<View>(R.id.${key}On).visibility=if(isSelected)View.VISIBLE else View.GONE;findViewById<View>(R.id.${key}Off).visibility=if(isSelected)View.GONE else View.VISIBLE;contentDescription=${ks(entry.title)}+if(isSelected)"：开启" else "：关闭"};showState();setOnClickListener{isSelected=!isSelected;showState();prefs.edit().putBoolean(${ks(entry.title)},isSelected).apply();onPreference(${ks(entry.title)},isSelected)}};root.findViewById<View>(R.id.${key}).setOnClickListener{root.findViewById<View>(R.id.${key}Toggle).performClick()}`);
  if(entry.target||entry.href)bind.push(`root.findViewById<View>(R.id.${key}).setOnClickListener{onNavigate(${ks(entry.target||entry.href)})}`);
  if(entry.action==='clear-cache')bind.push(`root.findViewById<View>(R.id.${key}).setOnClickListener{onNavigate("clear-cache")}`);
  return `<LinearLayout android:id="@+id/${key}" ${match} android:gravity="center_vertical" android:padding="@dimen/p_list_item_1" android:minHeight="@dimen/h_l1"><LinearLayout android:layout_width="0dp" android:layout_height="wrap_content" android:layout_weight="1" android:orientation="vertical">${text(entry.title)}${entry.description?text(entry.description,'','DeliverySecondary'):''}</LinearLayout>${trailing}</LinearLayout>`;
 };
 if(screen==='settings'){
  const switchSource=fs.readFileSync(path.join(root,'generated/android/components/lenovo_switch_on.xml'),'utf8');
  const width=switchSource.match(/android:layout_width="([0-9.]+dp)"/)[1],inset=switchSource.match(/android:layout_margin="([0-9.]+dp)"/)[1];
  write('android/res/values/switch_dimensions.xml',xml('<resources><dimen name="delivery_switch_width">'+width+'</dimen><dimen name="delivery_switch_inset">'+inset+'</dimen></resources>'));
  write('tokens/COMPONENT_DIMENSIONS.json',JSON.stringify({source:'generated/android/components/lenovo_switch_on.xml',aliases:{delivery_switch_width:width,delivery_switch_inset:inset},note:'公共V02原生组件尺寸原样抽取；高度size_24、圆点size_18、颜色与圆角使用既有token'},null,2));
  for(const name of ['lenovo_switch_on','lenovo_switch_off'])layout(name,fs.readFileSync(path.join(root,'generated/android/components/'+name+'.xml'),'utf8').replaceAll('"'+width+'"','"@dimen/delivery_switch_width"').replaceAll('"'+inset+'"','"@dimen/delivery_switch_inset"'));
  for(const name of ['lenovo_switch_knob','lenovo_switch_on_bg','lenovo_switch_off_bg'])write('android/res/drawable/'+name+'.xml',fs.readFileSync(path.join(root,'generated/android/drawable/'+name+'.xml'),'utf8'));
 }
 if(['settings','about','contact-info'].includes(screen)) {
  let index=0;
  if(bands.some(b=>b.entries?.some(e=>e.trailing)))write('android/res/drawable/ic_chevron_right_outline.xml',fs.readFileSync(path.join(root,'generated/android/drawable/ic_chevron_right_outline.xml'),'utf8').replaceAll('16dp','@dimen/size_16'));
  if(screen==='about')await raster('public/device-preview/about/store-icon.svg','store_icon');
  for(const band of bands){
   if(band.mode==='about-header'){content+=`<LinearLayout ${match} android:padding="@dimen/size_24" android:gravity="center" android:orientation="vertical"><ImageView android:layout_width="@dimen/size_50" android:layout_height="@dimen/size_50" android:src="@drawable/store_icon" android:contentDescription="应用商店"/>${text(band.title)}${text(band.copy,'','DeliverySecondary')}</LinearLayout>`;continue;}
   if(band.mode==='about-footer'){content+=`<LinearLayout ${match} android:gravity="center" android:orientation="vertical" android:padding="@dimen/size_24">${band.entries.map(t=>text(t,'','DeliverySecondary')).join('')}</LinearLayout>`;continue;}
   content+=(band.title?text(band.title,'android:padding="@dimen/p_list_item_1"','DeliverySecondary'):'')+`<LinearLayout ${match} android:orientation="vertical" android:background="@drawable/delivery_card">${band.entries.map(e=>row(e,index++)).join('')}</LinearLayout>`;
  }
 }
 if(screen==='privacy-modes'){
  const band=bands[0];
  content=text(band.title,'android:padding="@dimen/p_list_item_1"','DeliverySecondary')+`<RadioGroup android:id="@+id/modeChoices" ${match} android:background="@drawable/delivery_card">${band.entries.map(e=>`<RadioButton android:id="@+id/mode_${e.id}" ${match} style="@style/DeliveryText" android:padding="@dimen/p_list_item_1" android:buttonTint="@color/functional_green_6" android:text="${esc(e.title+'\n'+e.description)}"/>`).join('')}</RadioGroup>`+button(band.action,'withdraw');
  layout('delivery_privacy_confirm',`<LinearLayout ${ns} ${match} android:background="@drawable/delivery_surface" android:padding="@dimen/size_24" android:orientation="vertical">${text('确认切换？','android:id="@+id/confirmTitle" android:layout_gravity="center" android:textSize="@dimen/size_title_20"')}<ScrollView ${match} android:scrollbars="vertical">${text('','android:id="@+id/confirmCopy" android:paddingTop="@dimen/size_16" android:paddingBottom="@dimen/size_24"')}</ScrollView><LinearLayout ${match} android:gravity="center">${button('取消','confirmCancel',true)}${button('切换','confirmAccept')}</LinearLayout></LinearLayout>`);
  bind.push(`syncMode();root.findViewById<RadioButton>(R.id.mode_full).setOnClickListener{requestMode("full")};root.findViewById<RadioButton>(R.id.mode_basic).setOnClickListener{requestMode("basic")};root.findViewById<View>(R.id.withdraw).setOnClickListener{requestMode("withdraw")}`);
  members=`private var mode=prefs.getString("mode","full")?:"full"
 private fun syncMode(){root.findViewById<RadioGroup>(R.id.modeChoices).check(if(mode=="basic")R.id.mode_basic else R.id.mode_full)}
 private fun requestMode(next:String){syncMode();if(next==mode)return
 val dialog=Dialog(root.context);dialog.requestWindowFeature(Window.FEATURE_NO_TITLE);val card=LayoutInflater.from(root.context).inflate(R.layout.delivery_privacy_confirm,null);dialog.setContentView(card)
 val messages=when(next){${Object.entries(band.detail).map(([key,value])=>ks(key)+'->listOf('+[value.title,value.copy,value.cancel,value.confirm].map(ks).join(',')+')').join(';')};else->return}
 card.findViewById<TextView>(R.id.confirmTitle).text=messages[0];card.findViewById<TextView>(R.id.confirmCopy).text=messages[1]
 card.findViewById<Button>(R.id.confirmCancel).apply{text=messages[2];setOnClickListener{dialog.dismiss()}}
 card.findViewById<Button>(R.id.confirmAccept).apply{text=messages[3];setOnClickListener{if(next=="withdraw")onNavigate("withdraw-and-exit")else{mode=next;prefs.edit().putString("mode",mode).apply();syncMode();onPreference("mode:"+mode,true)};dialog.dismiss()}}
 dialog.window?.setBackgroundDrawable(ColorDrawable(Color.TRANSPARENT));dialog.show();val pad=root.resources.configuration.smallestScreenWidthDp>=600
 val cancel=card.findViewById<Button>(R.id.confirmCancel);val accept=card.findViewById<Button>(R.id.confirmAccept);val recommended=if(next=="full")accept else cancel;val other=if(next=="full")cancel else accept
 recommended.setBackgroundResource(R.drawable.delivery_primary);recommended.setTextColor(root.resources.getColor(R.color.on_accent_default));other.setBackgroundResource(R.drawable.delivery_action_selector);other.setTextColor(root.resources.getColor(R.color.functional_green_6))
 val actions=cancel.parent as LinearLayout;actions.orientation=if(pad)LinearLayout.HORIZONTAL else LinearLayout.VERTICAL;actions.removeAllViews();val ordered=if(pad)listOf(other,recommended)else listOf(recommended,other)
 ordered.forEachIndexed{i,button->val params=LinearLayout.LayoutParams(if(pad)0 else ViewGroup.LayoutParams.MATCH_PARENT,root.resources.getDimensionPixelSize(R.dimen.h_l1));params.weight=if(pad)1f else 0f;if(i>0){val gap=root.resources.getDimensionPixelSize(R.dimen.g_list_item_4);if(pad)params.marginStart=gap else params.topMargin=gap};actions.addView(button,params)}
 recommended.apply{isFocusableInTouchMode=true;requestFocus()}
 val width=if(pad)root.resources.getDimensionPixelSize(R.dimen.width_button_progress)+root.resources.getDimensionPixelSize(R.dimen.width_button_progress_half) else root.resources.displayMetrics.widthPixels
 dialog.window?.setLayout(width,ViewGroup.LayoutParams.WRAP_CONTENT);dialog.window?.setGravity(if(pad)Gravity.CENTER else Gravity.BOTTOM)
 val scrim=if(pad)R.color.ui_advanced_scrim_dialog_alert else R.color.ui_advanced_scrim_sheet;dialog.window?.addFlags(WindowManager.LayoutParams.FLAG_DIM_BEHIND);dialog.window?.setDimAmount(Color.alpha(root.resources.getColor(scrim))/255f)
 if(pad&&android.os.Build.VERSION.SDK_INT>=31){root.setRenderEffect(android.graphics.RenderEffect.createBlurEffect(root.resources.getDimension(R.dimen.size_12),root.resources.getDimension(R.dimen.size_12),android.graphics.Shader.TileMode.CLAMP));dialog.setOnDismissListener{root.setRenderEffect(null)}}
 }
`;
 }
 if(screen==='desktop-widgets'){
  const manifest=JSON.parse(fs.readFileSync(path.join(root,'assets-source/desktop-widgets/manifest.json'),'utf8'));
  write('tokens/WIDGET_GEOMETRY.json',JSON.stringify({source:'assets-source/desktop-widgets/manifest.json',coordinateSpace:'dp at design scale1',assets:manifest.assets},null,2));
  content=text(bands[0].copy,'android:padding="@dimen/size_16"','DeliverySecondary');
  const cards=[];
  for(const a of manifest.assets){
   await raster('public/device-preview/widgets/'+a.file,'widget_'+a.id);
   assets.push(['public/device-preview/widgets/'+a.file,'/device-preview/widgets/'+a.file]);
   const dimensions=[['stage_width',a.width],['stage_height',a.height],...a.play.map((v,i)=>['play_'+i,v]),...a.shuffle.map((v,i)=>['shuffle_'+i,v]),...a.icons.flatMap((rect,n)=>rect.map((v,i)=>['icon_'+n+'_'+i,v]))];
   write('android/res/values/widget_'+a.id+'.xml',xml('<resources>'+dimensions.map(([n,v])=>`<dimen name="widget_${a.id}_${n}">${v}dp</dimen>`).join('')+'</resources>'));
   const hotspots=['play','shuffle'].map(action=>`<Button android:id="@+id/${a.id}_${action}" android:layout_width="@dimen/widget_${a.id}_${action}_2" android:layout_height="@dimen/widget_${a.id}_${action}_3" android:layout_marginStart="@dimen/widget_${a.id}_${action}_0" android:layout_marginTop="@dimen/widget_${a.id}_${action}_1" android:alpha="0" android:text="${action==='play'?'玩更多':'换一换'}"/>`).join('');
   const gameRecords=JSON.parse(fs.readFileSync(path.join(root,'generated/data/minigames.json'),'utf8')).records;
   for(let n=0;n<gameRecords.length;n++)if(a.id===manifest.assets[0].id)await raster('public'+gameRecords[n].iconUrl,'widget_game_'+n);
   const overlays=a.icons.map((rect,n)=>`<ImageView android:id="@+id/${a.id}_icon_${n}" android:layout_width="@dimen/widget_${a.id}_icon_${n}_2" android:layout_height="@dimen/widget_${a.id}_icon_${n}_3" android:layout_marginStart="@dimen/widget_${a.id}_icon_${n}_0" android:layout_marginTop="@dimen/widget_${a.id}_icon_${n}_1" android:visibility="gone" android:scaleType="centerCrop" android:contentDescription="@null"/>`).join('');
   cards.push(`<LinearLayout android:layout_width="match_parent" android:layout_height="wrap_content" android:gravity="center" android:orientation="vertical" android:padding="@dimen/size_24" android:background="@drawable/delivery_surface"><FrameLayout android:layout_width="@dimen/widget_${a.id}_stage_width" android:layout_height="@dimen/widget_${a.id}_stage_height"><ImageView android:layout_width="match_parent" android:layout_height="match_parent" android:src="@drawable/widget_${a.id}" android:contentDescription="${a.title}预览"/>${overlays}${hotspots}</FrameLayout>${button('增加至桌面',a.id+'_add')}</LinearLayout>`);
   bind.push(`root.findViewById<View>(R.id.${a.id}_play).setOnClickListener{onNavigate("play")};root.findViewById<View>(R.id.${a.id}_shuffle).setOnClickListener{val ids=listOf(${a.icons.map((_,n)=>'R.id.'+a.id+'_icon_'+n).join(',')});val offset=offsets.getOrDefault(${ks(a.id)},0);ids.forEachIndexed{i,id->root.findViewById<ImageView>(id).apply{setImageResource(gameIcons[(offset+i)%gameIcons.size]);visibility=View.VISIBLE}};offsets[${ks(a.id)}]=(offset+ids.size)%gameIcons.size};root.findViewById<View>(R.id.${a.id}_add).setOnClickListener{onNavigate("pin-widget:${a.id}")}`);
   members=`private val offsets=mutableMapOf<String,Int>()\n private val gameIcons=listOf(${gameRecords.map((_,n)=>'R.drawable.widget_game_'+n).join(',')})\n`;
  }
  layout('delivery_widget_gallery',`<LinearLayout ${ns} ${match} android:orientation="vertical">${cards.join('')}</LinearLayout>`);
  layout('delivery_widget_gallery',`<LinearLayout ${ns} ${match} android:orientation="horizontal">${cards.map(c=>c.replace('android:layout_width="match_parent"','android:layout_width="0dp" android:layout_weight="1"')).join('')}</LinearLayout>`,'layout-sw600dp-land');
  content+='<include layout="@layout/delivery_widget_gallery"/>';
 }
 layout('lenovo_'+id+'_content',`<ScrollView ${ns} android:layout_width="match_parent" android:layout_height="match_parent" android:clipToPadding="false" android:paddingBottom="@dimen/h_l1"><LinearLayout ${match} android:orientation="vertical" android:paddingStart="@dimen/delivery_margin" android:paddingEnd="@dimen/delivery_margin">${content}</LinearLayout></ScrollView>`);
 return {code:imports+`class SettingsModuleBinder(private val root:View,private val onNavigate:(String)->Unit,private val onPreference:(String,Boolean)->Unit = {_,_->}){\n private val prefs=root.context.getSharedPreferences(${ks('lenovo_'+screen)},Context.MODE_PRIVATE)\n ${members}\n init{${bind.join('\n')}}\n}\n`,extraAssets:assets,contract:'SettingsModuleBinder(root,onNavigate,onPreference)。开关偏好保存在演示模块内，真实业务由宿主onPreference接入；onNavigate交宿主实现导航、清缓存、外链、账号及桌面固定请求。隐私模式在确认后写入偏好；withdraw-and-exit仅为宿主请求，不代替实际撤销授权。pin-widget只发起宿主接入请求，需宿主AppWidgetProvider与固定小部件API；原型增加至桌面按钮尚未接系统行为。联系数据、版本及渠道均沿用当前页面示例，正式值由宿主注入。单列设置列表；小部件Phone/Pad竖屏上下排列，Pad横屏并列。',sources:{file:'src/screens/bands.js',widgets:'assets-source/desktop-widgets/manifest.json'}};
}
