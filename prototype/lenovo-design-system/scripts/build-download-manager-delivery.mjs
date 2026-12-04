#!/usr/bin/env node
// 下载管理独立交付：当前 React 页面同源 Demo + Android 标准资源。
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { buildPageDemo, writeScopedGlobalRule } from './page-delivery-demo.mjs';
import sharp from 'sharp';
import { verifyNative } from './verify-download-manager-native.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const id = 'v2_download_manager';
const name = 'V2-下载管理-任务与应用推荐组';
const XML_DELIVERY_KEYWORDS='打包 下载 压缩包 交付包 ZIP DEMO 导出 交付 给研发 资源包';
const out = path.join(root, 'generated/packages', id);
const res = 'android/res';
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'lenovo-download-delivery-'));
const timestamp = new Date().toISOString();
const read = p => fs.readFileSync(path.join(root, p), 'utf8');
const write = (p, value) => { const dest = path.join(out, p); fs.mkdirSync(path.dirname(dest), { recursive: true }); fs.writeFileSync(dest, value); };
const copy = (source, dest) => { fs.mkdirSync(path.dirname(path.join(out, dest)), { recursive: true }); fs.copyFileSync(source, path.join(out, dest)); };
const files = dir => fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => e.isDirectory() ? files(path.join(dir, e.name)) : [path.join(dir, e.name)]);
const xml = body => `<?xml version="1.0" encoding="utf-8"?>\n${body}\n`;
const resources = entries => xml(`<resources>\n${entries.join('\n')}\n</resources>`);
const ns = 'xmlns:android="http://schemas.android.com/apk/res/android"';
const size = 'android:layout_width="match_parent" android:layout_height="wrap_content"';
const wrap = 'android:layout_width="wrap_content" android:layout_height="wrap_content"';
const d = x => `@dimen/${x}`;
const c = x => `@color/${x}`;
const text = (value, extra = '', style = 'DownloadText') => `<TextView ${wrap} style="@style/${style}" android:text="${value}" ${extra}/>`;
const line = '<View android:layout_width="match_parent" android:layout_height="@dimen/stroke_width" android:layout_marginStart="@dimen/download_divider_inset" android:layout_marginEnd="@dimen/size_12" android:background="@color/ui_basic_line_1" />';
const header = `<!--
LENOVO V2 MODULE DELIVERY
Keywords: ${XML_DELIVERY_KEYWORDS}
Module: ${id} | 下载管理
模块 ID: ${id} / 下载管理
Figma: JakQ1Sd8r5p7GmDxsX2CyR / 312:67380 / Phone 5759:180289 / Pad 5846:243713
维护: 仅改生成器和同源组件；更新后重建本模块并执行 native/离线验收
关键词: 下载管理 下载任务 暂停 继续 删除下载 空任务 Phone Pad 横屏 竖屏
 group_type_code: ${id}
 group_type_name: ${name}
Title: 下载管理；货架: 猜你喜欢、热门下载
Card: 同源应用任务行
Size: Phone360 / Pad800 / Pad1280；尺寸和样式引用既有token
Gradient: ScrollOverlay token渐隐
Background-gradient: none
Detail: 宿主路由回调，不包含目标页
Entry: @layout/lenovo_v2_download_manager
Content: @layout/lenovo_v2_download_manager_content
卡片: 同源应用任务行；尺寸和样式均引用现有 token
Adaptation: Phone一列 / Pad竖屏两列 / 横屏三列；任务按n/N占列宽，多行满宽
Peek: 仅推荐货架横滑，任务区不露边；见 docs/GLOBAL_CARD_RULE.md
入口布局: lenovo_v2_download_manager.xml
内容布局: lenovo_v2_download_manager_content.xml
还原说明: docs/XML_RESTORATION.md
-->`;
const layout = (name, body, qualifier = 'layout') => write(`${res}/${qualifier}/lenovo_${name}.xml`, xml(`${header}\n${body}`));

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
try {
  // 既有 Android token 是唯一数值源；只抽取本模块实际引用及其传递依赖。
  const tokenXml = read('generated/android/code.xml') + read('generated/android/component-resources.xml');
  const tokenMap = new Map([...tokenXml.matchAll(/<(color|dimen|string|integer|bool) name="([^"]+)">([^<]*)<\/\1>/g)].map(m => [`${m[1]}/${m[2]}`, { type: m[1], name: m[2], value: m[3] }]));
  const token = (type, key) => { const t = tokenMap.get(`${type}/${key}`); if (!t) throw new Error(`缺少既有 token: ${type}/${key}`); return t.value; };
  const dp = key => parseFloat(token('dimen', key));
  const aliases = {
    download_row_height: '@dimen/h_xl', download_margin: '@dimen/spacing_screen_margin_phone',
    download_divider_inset: `${dp('size_50') + 2 * dp('size_12')}dp`,
    download_bottom_inset: `${dp('h_l1') + dp('size_24')}dp`,
    download_tail: `${dp('h_l1') * 2 + dp('size_24')}dp`,
    download_top_inset: '@dimen/h_l3',
    download_dialog_width: '@dimen/width_button_progress',
    download_empty_art: '@dimen/h_xl',
    download_empty_height: `${dp('h_xl')*3+dp('size_40')+dp('size_20')}dp`,
    /* 下载任务内容区最小高度：与空态同一公式 300dp，任务只有 1 条时也不收缩。 */
    download_section_min_height: `${dp('h_xl')*3+dp('size_40')+dp('size_20')}dp`,
    download_empty_bottom: `${dp('size_40')+dp('size_20')}dp`,
    download_hot_column_width: `${360-2*dp('spacing_screen_margin_phone')}dp`,
    download_hot_gap: '@dimen/spacing_list_item_gap_phone',
    download_dialog_blur: '@dimen/size_12',
    download_empty_image_width: '@dimen/h_xl',
    download_empty_image_height: '@dimen/h_xl',
    download_dialog_body_height: `${dp('size_body_14')*1.5}dp`,
  };
  const aliasDefinitions = new Map(Object.entries(aliases).map(([key, value]) => [`dimen/${key}`, { type: 'dimen', name: key, value }]));
  const mask=read('src/device-preview.css').match(/\.dp-uninstall-modal-backdrop\.is-pad,[\s\S]*?\{\s*background:\s*rgba\(([^)]+)\)/);
  if(!mask)throw new Error('空间管理 Pad 遮罩来源缺失');
  const rgba=mask[1].split(',').map(Number),byte=n=>Math.round(n).toString(16).padStart(2,'0').toUpperCase();
  aliasDefinitions.set('color/download_pad_scrim',{type:'color',name:'download_pad_scrim',value:'#'+byte(rgba[3]*255)+rgba.slice(0,3).map(byte).join('')});
  // 专用资源别名的来源公式同步记录在 spec，禁止引入独立视觉规格。
  const strings = {
    download_title: '下载管理', download_task_count: '下载任务（%1$d）', download_empty: '当前没有下载任务',
    download_find: '更多应用', download_guess: '猜你喜欢', download_hot: '热门下载', download_more: '更多',
    download_pause: '暂停', download_resume: '继续', download_pause_all: '全部暂停', download_resume_all: '全部继续',
    download_delete: '删除下载', download_cancel: '取消', download_cancel_task: '取消下载', download_back: '返回',
    download_delete_message: '这将清空当前下载进度，确认删除下载任务？', download_install: '安装', download_installing: '安装中',
    download_paused: '暂停中', download_finished: '下载完成', download_bytes: '1.3M/85.0M', download_percent: '50%',
  };
  write(`${res}/values/strings.xml`, resources(Object.entries(strings).map(([k,v]) => `<string name="${k}">${v}</string>`)));
  const styles = `<style name="DownloadText"><item name="android:fontFamily">@string/font_hyqihei</item><item name="android:textSize">@dimen/size_title_16</item><item name="android:textColor">@color/ui_basic_text_1</item><item name="android:maxLines">1</item><item name="android:ellipsize">end</item></style>
<style name="DownloadSecondary" parent="DownloadText"><item name="android:textSize">@dimen/size_subtitle_12</item><item name="android:textColor">@color/ui_basic_text_2</item></style>
<style name="DownloadButton" parent="DownloadText"><item name="android:textSize">@dimen/size_button_14</item><item name="android:textColor">@color/download_button_text</item><item name="android:gravity">center</item><item name="android:background">@drawable/download_button_selector</item><item name="android:paddingStart">@dimen/p_button_m1</item><item name="android:paddingEnd">@dimen/p_button_m1</item></style>`;
  write(`${res}/values/styles.xml`, resources([styles]));
  const shape = (name, color, radius, stroke = false) => write(`${res}/drawable/${name}.xml`, xml(`<shape ${ns} android:shape="rectangle"><solid android:color="${c(color)}"/><corners android:radius="${d(radius)}"/>${stroke ? `<stroke android:width="@dimen/stroke_width" android:color="@color/ui_basic_line_4"/>` : ''}</shape>`));
  shape('download_card_surface', 'ui_advanced_fill_list_item_card', 'r_l1', true);
  shape('download_button_surface', 'ui_basic_fill_element_2', 'r_full');
  shape('download_primary_surface', 'functional_green_6', 'r_full');
  shape('download_icon_surface', 'ui_basic_fill_element_2', 'r_m2');
  shape('download_shelf_icon_surface', 'ui_basic_fill_element_2', 'r_m3');
  shape('download_tag_purple', 'functional_purple_1', 'r_tag');
  shape('download_tag_red', 'functional_red_1', 'r_tag');
  shape('download_dialog_surface', 'ui_basic_bg_base_2', 'r_l2');
  write(`${res}/drawable/download_progress.xml`, xml(`<layer-list ${ns}><item android:drawable="@drawable/download_button_surface"/><item android:id="@android:id/progress"><clip android:drawable="@drawable/download_primary_surface" android:clipOrientation="horizontal" android:gravity="start"/></item></layer-list>`));
  for (const [direction, angle] of [['top', '270'], ['bottom', '90']]) write(`${res}/drawable/download_overlay_${direction}.xml`, xml(`<shape ${ns}><gradient android:angle="${angle}" android:startColor="@color/ui_advanced_gradient_scroll_overlay_s3" android:centerColor="@color/ui_advanced_gradient_scroll_overlay_s2" android:endColor="@color/ui_advanced_gradient_scroll_overlay_s1"/></shape>`));

  const titleBar = `<FrameLayout ${ns} android:layout_width="match_parent" android:layout_height="@dimen/download_top_inset" android:paddingStart="@dimen/download_margin" android:paddingEnd="@dimen/download_margin">${text('@string/download_title', 'android:layout_gravity="center" android:textStyle="bold"')}<ImageButton android:id="@+id/downloadBack" android:layout_width="@dimen/h_m3" android:layout_height="@dimen/h_m3" android:layout_gravity="center_vertical|start" android:background="@drawable/download_card_surface" android:padding="@dimen/g_list_item_2" android:src="@drawable/download_back" android:tint="@color/ui_basic_text_1" android:contentDescription="@string/download_back"/></FrameLayout>`;
  layout('list_section_title_bar', titleBar);
  const entry = `<FrameLayout ${ns} android:layout_width="match_parent" android:layout_height="match_parent" android:background="@color/ui_basic_bg_base_1">
<include layout="@layout/lenovo_v2_download_manager_content" android:layout_width="match_parent" android:layout_height="match_parent" android:layout_marginTop="@dimen/download_top_inset"/>
<View android:id="@+id/downloadTopOverlay" android:layout_width="match_parent" android:layout_height="@dimen/download_top_inset" android:background="@drawable/download_overlay_top" android:alpha="0" android:importantForAccessibility="no"/>
<include layout="@layout/lenovo_list_section_title_bar"/>
<include layout="@layout/lenovo_download_bottom_bar" android:layout_width="match_parent" android:layout_height="@dimen/download_bottom_inset" android:layout_gravity="bottom"/>
</FrameLayout>`;
  layout('v2_download_manager', entry);
  const button = (textKey, idName, primary = false) => `<Button android:id="@+id/${idName}" style="@style/DownloadButton" android:layout_width="@dimen/mw_button_m3" android:layout_height="@dimen/h_m2" android:minHeight="0dp" android:minWidth="0dp" android:stateListAnimator="@null" android:text="@string/${textKey}"${primary ? ' android:background="@drawable/download_primary_surface" android:textColor="@color/on_accent_default"' : ''}/>`;
  layout('download_bottom_bar', `<FrameLayout ${ns} android:id="@+id/downloadBottomBar" android:layout_width="match_parent" android:layout_height="@dimen/download_bottom_inset" android:background="@drawable/download_overlay_bottom" android:paddingBottom="@dimen/size_12"><Button android:id="@+id/downloadPauseAll" style="@style/DownloadButton" android:layout_width="@dimen/width_button_progress" android:layout_height="@dimen/h_l1" android:layout_gravity="bottom|center_horizontal" android:background="@drawable/download_primary_surface" android:textColor="@color/on_accent_default" android:text="@string/download_pause" android:textSize="@dimen/size_button_16" android:minHeight="0dp" android:stateListAnimator="@null"/></FrameLayout>`);
  // 两层文字由绑定器按进度裁切，使绿色填充上仍为白字。
  layout('download_task_item', `<LinearLayout ${ns} android:layout_width="match_parent" android:layout_height="@dimen/download_row_height" android:gravity="center_vertical" android:orientation="horizontal" android:padding="@dimen/size_12">
<ImageView android:id="@+id/downloadAppIcon" android:layout_width="@dimen/size_50" android:layout_height="@dimen/size_50" android:background="@drawable/download_icon_surface" android:clipToOutline="true" android:scaleType="centerCrop" android:src="@drawable/download_xiaohongshu" android:contentDescription="@null"/>
<LinearLayout android:layout_width="0dp" android:layout_height="wrap_content" android:layout_weight="1" android:layout_marginStart="@dimen/size_12" android:orientation="vertical">${text('小红书', 'android:id="@+id/downloadAppName"')}${text('@string/download_bytes', 'android:id="@+id/downloadAppStatus" android:layout_marginTop="@dimen/g_list_item_1"', 'DownloadSecondary')}</LinearLayout>
<ImageButton android:id="@+id/downloadCancel" android:layout_width="@dimen/size_24" android:layout_height="@dimen/size_24" android:layout_marginEnd="@dimen/g_list_item_4" android:padding="@dimen/g_list_item_1" android:background="@android:color/transparent" android:src="@drawable/download_close" android:tint="@color/ui_basic_text_2" android:contentDescription="@string/download_cancel_task"/>
<FrameLayout android:id="@+id/downloadProgress" android:layout_width="@dimen/mw_button_m3" android:layout_height="@dimen/h_m2" android:background="@drawable/download_progress" android:contentDescription="@string/download_pause">${text('@string/download_percent', 'android:id="@+id/downloadProgressText" android:layout_width="match_parent" android:layout_height="match_parent"', 'DownloadButton').replace('android:layout_width="wrap_content" android:layout_height="wrap_content" ', '').replace('style="@style/DownloadButton"', 'style="@style/DownloadButton" android:background="@android:color/transparent"')}${text('@string/download_percent', 'android:id="@+id/downloadProgressOnAccent" android:layout_width="match_parent" android:layout_height="match_parent" android:textColor="@color/on_accent_default"', 'DownloadButton').replace('android:layout_width="wrap_content" android:layout_height="wrap_content" ', '').replace('style="@style/DownloadButton"', 'style="@style/DownloadButton" android:background="@android:color/transparent"')}</FrameLayout>
</LinearLayout>`);
  const phoneApps = [['小红书','xiaohongshu'],['微信','wechat'],['支付宝','alipay'],['淘宝','taobao'],['抖音','douyin']];
  const padApps = [['小红书','xiaohongshu'],['中国银行','bank_of_china'],['QQ','qq'],['钉钉','dingtalk'],['苏宁易购','suning']];
  const shelfApps = [['微信','wechat','随时联系，分享生活'],['支付宝','alipay','支付便捷，生活省心'],['淘宝','taobao','发现好物，轻松选购'],['抖音','douyin','看短视频，发现精彩'],['小红书','xiaohongshu','发现灵感，记录生活'],['美团','meituan','吃喝玩乐，一站安排'],['高德地图','gaode','精准导航，轻松出行'],['京东','jingdong','品质好物，便捷到家'],['QQ音乐','qqmusic','随心畅听，发现好歌'],['哔哩哔哩','bilibili','兴趣视频，精彩相伴'],['知乎','zhihu','分享知识，寻找答案'],['腾讯视频','tencent','热门好剧，随时观看']];
  const shelfTitle = key => `<LinearLayout ${size} android:orientation="horizontal" android:gravity="center_vertical" android:paddingTop="@dimen/size_16" android:paddingBottom="@dimen/p_list_item_2">${text(`@string/${key}`, 'android:layout_width="0dp" android:layout_weight="1" android:textStyle="bold"').replace('android:layout_width="wrap_content" ', '')}${text('@string/download_more', '', 'DownloadSecondary')}</LinearLayout>`;
  const icon = (asset, dimen = 'size_56') => `<ImageView android:layout_width="${d(dimen)}" android:layout_height="${d(dimen)}" android:background="@drawable/download_shelf_icon_surface" android:clipToOutline="true" android:scaleType="centerCrop" android:src="@drawable/download_${asset}" android:contentDescription="@null"/>`;
  const collection = shelfApps.concat(shelfApps.slice(0,2)).map(([app,asset],i) => `<LinearLayout android:layout_width="wrap_content" android:layout_height="wrap_content" android:padding="@dimen/p_list_item_2" android:orientation="vertical" android:gravity="center_horizontal">${icon(asset)}${text(app,'android:layout_marginTop="@dimen/g_list_item_3"','DownloadSecondary')}${button('download_install',`downloadInstall${i}`)}</LinearLayout>`).join('\n');
  layout('download_recommendations', `<LinearLayout ${ns} ${size} android:orientation="vertical">${shelfTitle('download_guess')}<HorizontalScrollView ${size} android:scrollbars="none" android:clipToPadding="false"><LinearLayout ${wrap} android:orientation="horizontal">${collection}</LinearLayout></HorizontalScrollView></LinearLayout>`);
  const row = ([app,asset,desc],i) => `<LinearLayout android:layout_width="match_parent" android:layout_height="@dimen/h_xl" android:orientation="horizontal" android:gravity="center_vertical" android:padding="@dimen/p_list_item_2">${icon(asset)}<LinearLayout android:layout_width="0dp" android:layout_height="wrap_content" android:layout_weight="1" android:layout_marginStart="@dimen/size_12" android:orientation="vertical">${text(app)}${text(desc,'','DownloadSecondary')}${i===0?`<LinearLayout ${wrap} android:orientation="horizontal">${text('50%用户在用','android:textColor="@color/functional_purple_6" android:textSize="@dimen/size_subtitle_10" android:background="@drawable/download_tag_purple" android:padding="@dimen/p_list_item_1"','DownloadSecondary')}${text('本周飙升','android:textColor="@color/functional_red_6" android:textSize="@dimen/size_subtitle_10" android:layout_marginStart="@dimen/g_list_item_1" android:background="@drawable/download_tag_red" android:padding="@dimen/p_list_item_1"','DownloadSecondary')}</LinearLayout>`:''}</LinearLayout>${button('download_install',`downloadHotInstall${i}`)}</LinearLayout>`;
  for (const [qualifier, columns] of [['layout',1],['layout-sw600dp',2],['layout-sw600dp-land',3]]) {
    const pad = columns > 1;
    const tasks = pad ? padApps : phoneApps;
    for (const [state, count] of [['default',1],['multiple',5],['empty',0]]) {
      const entries = tasks.slice(0,count).map(([app,asset], i) => {
        // 静态预览也使用真实图标与名称，每项仍与运行时项采用同一 XML 母版。
        let item = fs.readFileSync(path.join(out,res,'layout/lenovo_download_task_item.xml'),'utf8').split('\n').slice(1).join('\n').replace(header,'').replace('xmlns:android="http://schemas.android.com/apk/res/android"','').replace('android:layout_width="match_parent"','android:layout_width="0dp" android:layout_columnWeight="1" android:layout_gravity="fill_horizontal"').replace('android:text="小红书"',`android:text="${app}"`).replace('@drawable/download_xiaohongshu',`@drawable/download_${asset}`);
        if (pad && i === 3) item=item.replace('@string/download_bytes','@string/download_finished').replaceAll('@string/download_percent','@string/download_installing');
        if (pad && i === 4) item=item.replace('@string/download_bytes','@string/download_paused').replaceAll('@string/download_percent','@string/download_resume');
        const divider = i + columns < count ? line : '';
        item = item.replace('android:layout_width="0dp" android:layout_columnWeight="1" android:layout_gravity="fill_horizontal"','android:layout_width="match_parent"');
        return `<LinearLayout android:layout_width="0dp" android:layout_height="wrap_content" android:layout_column="${i%columns}" android:layout_row="${Math.floor(i/columns)}" android:layout_columnWeight="1" android:layout_gravity="fill_horizontal" android:orientation="vertical">${item}${divider}</LinearLayout>`;
      }).join('\n');
      const empty = `<LinearLayout android:id="@+id/downloadEmpty" android:layout_width="match_parent" android:layout_height="@dimen/download_empty_height" android:orientation="vertical" android:gravity="center" android:paddingTop="@dimen/size_40" android:paddingBottom="@dimen/download_empty_bottom"><FrameLayout android:layout_width="@dimen/download_empty_art" android:layout_height="@dimen/download_empty_art" android:layout_marginBottom="@dimen/g_list_item_4"><ImageView android:layout_width="@dimen/download_empty_image_width" android:layout_height="@dimen/download_empty_image_height" android:layout_gravity="center" android:scaleType="fitCenter" android:src="@drawable/download_empty" android:contentDescription="@null"/></FrameLayout>${text('@string/download_empty','android:layout_marginBottom="@dimen/size_20" android:textSize="@dimen/size_title_20" android:textStyle="bold" android:includeFontPadding="false" android:textColor="@color/ui_basic_text_2"')}${button('download_find','downloadFind').replace('android:layout_width="@dimen/mw_button_m3"','android:layout_width="wrap_content" android:minWidth="@dimen/mw_button_m3"').replace('android:minWidth="0dp"','').replace('android:text="@string/download_find"','android:text="@string/download_find" android:textColor="@color/ui_basic_text_1" android:paddingStart="@dimen/p_button_m2" android:paddingEnd="@dimen/p_button_m2"')}</LinearLayout>`;
      const used = count < columns ? count : columns;
      const taskGroup = `<LinearLayout ${size} android:orientation="horizontal"><GridLayout android:id="@+id/downloadTaskGrid" android:layout_width="0dp" android:layout_height="wrap_content" android:layout_weight="${used}" android:columnCount="${Math.max(1,Math.min(count,columns))}" android:alignmentMode="alignBounds" android:background="@drawable/download_card_surface">${entries}</GridLayout>${used<columns ? `<Space android:layout_width="0dp" android:layout_height="0dp" android:layout_weight="${columns-used}"/>` : ''}</LinearLayout>`;
      layout(`download_tasks_${state}`, `<LinearLayout ${ns} android:id="@+id/downloadTaskSection" ${size} android:minHeight="@dimen/download_section_min_height" android:orientation="vertical">${count ? text(`下载任务（${count}）`,'android:id="@+id/downloadTaskHeading" android:textStyle="bold" android:layout_marginBottom="@dimen/p_list_item_2"')+taskGroup : empty}</LinearLayout>`, qualifier);
    }
    const hotApps=pad?shelfApps.slice(2).concat(shelfApps.slice(0,2)):shelfApps.slice(5,11);
    const hot = Array.from({length:Math.ceil(hotApps.length/3)},(_,col)=>`<LinearLayout android:layout_width="@dimen/download_hot_column_width" android:layout_height="wrap_content" android:layout_marginEnd="@dimen/download_hot_gap" android:orientation="vertical">${hotApps.slice(col*3,col*3+3).map((app,offset)=>row(app,col*3+offset)).join(line)}</LinearLayout>`).join('\n');
    layout('download_hot', `<LinearLayout ${ns} ${size} android:orientation="vertical">${shelfTitle('download_hot')}<HorizontalScrollView android:id="@+id/downloadHotScroll" ${size} android:scrollbars="none"><LinearLayout ${wrap} android:orientation="horizontal">${hot}</LinearLayout></HorizontalScrollView></LinearLayout>`,qualifier);
  }
  layout('v2_download_manager_content', `<ScrollView ${ns} android:id="@+id/downloadScroll" android:layout_width="match_parent" android:layout_height="match_parent" android:clipToPadding="false" android:paddingBottom="@dimen/download_tail" android:scrollbars="none"><LinearLayout ${size} android:paddingStart="@dimen/download_margin" android:paddingEnd="@dimen/download_margin" android:orientation="vertical"><FrameLayout android:id="@+id/downloadTaskHost" ${size}><include layout="@layout/lenovo_download_tasks_default"/></FrameLayout><include layout="@layout/lenovo_download_recommendations"/><include layout="@layout/lenovo_download_hot"/></LinearLayout></ScrollView>`);
  for (const [qualifier, pad] of [['layout',false],['layout-sw600dp',true]]) {
    layout('download_delete_dialog', pad ? `<FrameLayout ${ns} android:layout_width="match_parent" android:layout_height="match_parent"><LinearLayout android:id="@+id/downloadDialogCard" android:layout_width="@dimen/download_dialog_width" android:layout_height="wrap_content" android:layout_gravity="center" android:background="@drawable/download_dialog_surface" android:paddingTop="@dimen/size_16" android:orientation="vertical"><LinearLayout ${size} android:orientation="vertical" android:gravity="center" android:padding="@dimen/size_24"><TextView android:layout_width="match_parent" style="@style/DownloadText" android:text="@string/download_delete" android:textSize="@dimen/size_title_20" android:layout_height="@dimen/size_24" android:gravity="center" android:includeFontPadding="false" android:textStyle="bold"/><TextView android:layout_width="match_parent" style="@style/DownloadText" android:text="@string/download_delete_message" android:textSize="@dimen/size_body_14" android:layout_height="@dimen/download_dialog_body_height" android:layout_marginTop="@dimen/p_list_item_2" android:gravity="center" android:includeFontPadding="false"/></LinearLayout><LinearLayout ${size} android:orientation="horizontal" android:paddingStart="@dimen/size_20" android:paddingEnd="@dimen/size_20" android:paddingBottom="@dimen/size_20">${button('download_cancel','downloadDialogCancel').replace('android:layout_width="@dimen/mw_button_m3"','android:layout_width="0dp" android:layout_weight="1"').replace('@dimen/h_m2','@dimen/h_l1').replace('android:text="@string/download_cancel"','android:text="@string/download_cancel" android:textSize="@dimen/size_button_16" android:textColor="@color/ui_basic_text_1"')}${button('download_delete','downloadDialogConfirm',true).replace('android:layout_width="@dimen/mw_button_m3"','android:layout_width="0dp" android:layout_weight="1" android:layout_marginStart="@dimen/size_12"').replace('@dimen/h_m2','@dimen/h_l1').replace('android:text="@string/download_delete"','android:text="@string/download_delete" android:textSize="@dimen/size_button_16"')}</LinearLayout></LinearLayout></FrameLayout>` : `<FrameLayout ${ns} android:layout_width="match_parent" android:layout_height="match_parent" android:background="@color/ui_advanced_scrim_sheet"><LinearLayout android:id="@+id/downloadDialogCard" android:layout_width="${pad?'@dimen/download_dialog_width':'match_parent'}" android:layout_height="wrap_content" android:layout_gravity="${pad?'center':'bottom'}" android:background="@drawable/download_dialog_surface" android:padding="@dimen/size_24" android:orientation="vertical">${text('@string/download_delete','android:layout_gravity="center_horizontal" android:textStyle="bold"')}${text('@string/download_delete_message','android:maxLines="3" android:layout_marginTop="@dimen/size_12"','DownloadSecondary').replace('android:maxLines="1"','')}<LinearLayout ${size} android:layout_marginTop="@dimen/size_24" android:orientation="horizontal">${button('download_cancel','downloadDialogCancel').replace('android:layout_width="@dimen/mw_button_m3"','android:layout_width="0dp" android:layout_weight="1"')}${button('download_delete','downloadDialogConfirm',true).replace('android:layout_width="@dimen/mw_button_m3"','android:layout_width="0dp" android:layout_weight="1" android:layout_marginStart="@dimen/size_12"')}</LinearLayout></LinearLayout></FrameLayout>`,qualifier);
  }
  // Pad 保持同一 token，限定目录仅覆盖屏边距、列数、弹窗宽度和底部壳层高度。
  for(const [folder,columns] of [['values',1],['values-sw600dp',2],['values-sw600dp-land',3]]) {
    const entries=[`<integer name="download_columns">${columns}</integer>`];
    if(columns>1) entries.push(`<dimen name="download_hot_column_width">${((columns===2?800:1280)-2*dp('spacing_screen_margin_pad')-(columns-1)*dp('spacing_list_item_gap_pad'))/columns}dp</dimen>`, '<dimen name="download_hot_gap">@dimen/spacing_list_item_gap_pad</dimen>','<dimen name="download_margin">@dimen/spacing_screen_margin_pad</dimen>',`<dimen name="download_bottom_inset">${dp('h_l1')+dp('size_24')}dp</dimen>`,`<dimen name="download_tail">${dp('h_l1')*2+dp('size_24')}dp</dimen>`,`<dimen name="download_dialog_width">${dp('width_button_progress')+dp('width_button_progress_half')}dp</dimen>`);
    write(`${res}/${folder}/download_config.xml`,resources(entries));
  }
  for (const file of fs.readdirSync(path.join(root,'public/device-preview/downloads'))) {
    if(file.endsWith('.png')) { const dest=path.join(out,res,'drawable-nodpi','download_'+file.replaceAll('-','_')); fs.mkdirSync(path.dirname(dest),{recursive:true}); await sharp(path.join(root,'public/device-preview/downloads',file)).png().toFile(dest); }
  }
  for(const [source,target] of [['public/device-preview/downloads/empty-files.svg','empty']]) {
    const dest=path.join(out,res,'drawable-nodpi',`download_${target}.png`); fs.mkdirSync(path.dirname(dest),{recursive:true}); await sharp(path.join(root,source),{density:288}).png().toFile(dest);
  }
  for(const [source,target]of [['ic_close_outline.svg','close'],['ic_chevron-left_outline.svg','back']]) {
    const sourceSvg=read('icons/figma/'+source),paths=[...sourceSvg.matchAll(/ d="([^"]+)"/g)].map(m=>m[1]);
    if(!paths.length)throw new Error('矢量图标无路径: '+source);
    write(`${res}/drawable/download_${target}.xml`,xml(`<vector ${ns} android:width="@dimen/size_24" android:height="@dimen/size_24" android:viewportWidth="24" android:viewportHeight="24">${paths.map(p=>`<path android:fillColor="@color/ui_basic_text_1" android:pathData="${p}"/>`).join('')}</vector>`));
  }
  write(`${res}/color/download_button_text.xml`,xml(`<selector ${ns}><item android:state_enabled="false" android:color="@color/ui_basic_text_3"/><item android:color="@color/functional_green_6"/></selector>`));
  write(`${res}/drawable/download_button_selector.xml`,xml(`<selector ${ns}><item android:state_pressed="true" android:drawable="@drawable/download_button_surface"/><item android:drawable="@drawable/download_button_surface"/></selector>`));
  // 定义闭包：只带本模块引用到的 token，颜色生成原生 values-night 覆盖。
  const nativeSources=files(path.join(out,'android')).filter(f=>f.endsWith('.xml')).map(f=>fs.readFileSync(f,'utf8')).join('\n');
  const needed=new Map();
  const collect=(type,key)=>{
    if(key.startsWith('download_')&&!aliasDefinitions.has(`${type}/${key}`))return;
    const k=`${type}/${key}`; if(needed.has(k))return;
    const record=aliasDefinitions.get(k)||tokenMap.get(k)||(type==='color'&&tokenMap.get(`color/${key}_light`) ? {type,name:key,value:token('color',`${key}_light`)}:null);
    if(!record)throw new Error(`未解析资源 ${k}`); needed.set(k,record);
    for(const m of record.value.matchAll(/@(color|dimen|string)\/([a-z0-9_]+)/g))collect(m[1],m[2]);
  };
  for(const m of nativeSources.matchAll(/@(color|dimen|string)\/([a-z0-9_]+)/g))collect(m[1],m[2]);
  for(const key of Object.keys(aliases))collect('dimen',key);
  collect('color','download_pad_scrim');
  const asXml=r=>`<${r.type} name="${r.name}">${r.value}</${r.type}>`;
  write(`${res}/values/download_tokens.xml`,resources([...needed.values()].map(asXml)));
  write(`${res}/values-night/download_colors.xml`,resources([...needed.values()].filter(r=>r.type==='color').map(r=>({...r,value:tokenMap.get(`color/${r.name}_dark`)?.value||r.value})).map(asXml)));
  write('tokens/code.xml',resources([...needed.values()].map(asXml)));
  write('tokens/SOURCES.json',JSON.stringify({source:['generated/android/code.xml','generated/android/component-resources.xml'],aliases,colorMappings:{download_pad_scrim:'src/device-preview.css .dp-uninstall-modal-backdrop.is-pad background'},notes:'Business bottom=h_l1+size_24; tail=bottom+h_l1; dialog=width_button_progress+width_button_progress_half. Number of columns is layout data.'},null,2));
  write('android/kotlin/DownloadManagerBinder.kt', `package com.lenovo.downloadmanager

import android.app.Dialog
import android.graphics.Rect
import android.graphics.RenderEffect
import android.graphics.Shader
import android.graphics.drawable.LayerDrawable
import android.os.Build
import android.view.Gravity
import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import android.view.WindowManager
import android.widget.*

/** 把本文件 package / R 指向宿主 namespace。下载引擎通过 onToggle / onDelete 接入。 */
class DownloadManagerBinder(
    private val root: View,
    private val onToggle: (Task) -> Unit,
    private val onDelete: (Task) -> Unit,
    private val onFind: () -> Unit,
    private val onBack: () -> Unit
) {
    data class Task(val id: String, val name: String, val icon: Int,
        val state: String = "downloading", val progress: Int = 50,
        val bytes: String = "1.3M/85.0M")
    private var tasks = emptyList<Task>()
    private val context get() = root.context
    private val columns get() = context.resources.getInteger(R.integer.download_columns)
    init {
        root.findViewById<View>(R.id.downloadBack).setOnClickListener { onBack() }
        val hot = root.findViewById<HorizontalScrollView>(R.id.downloadHotScroll)
        hot.addOnLayoutChangeListener { _, _, _, _, _, _, _, _, _ ->
            val group = hot.getChildAt(0) as LinearLayout
            val gap = context.resources.getDimensionPixelSize(R.dimen.download_hot_gap)
            val width = (hot.width - (columns-1)*gap)/columns
            for(index in 0 until group.childCount) {
                val item = group.getChildAt(index)
                if(item.layoutParams.width != width) item.layoutParams = (item.layoutParams as LinearLayout.LayoutParams).apply { this.width = width; marginEnd = gap }
            }
        }
        val scroll = root.findViewById<ScrollView>(R.id.downloadScroll)
        scroll.viewTreeObserver.addOnScrollChangedListener {
            root.findViewById<View>(R.id.downloadTopOverlay).alpha =
                (scroll.scrollY / context.resources.getDimension(R.dimen.size_24)).coerceIn(0f, 1f)
        }
    }
    /** 同一份任务列表也应驱动“我的”入口数量与图标；删完最后一条传入 emptyList。 */
    fun submit(items: List<Task>) {
        tasks = items.filter { it.state != "installed" && it.state != "deleted" }
        val host = root.findViewById<FrameLayout>(R.id.downloadTaskHost)
        host.removeAllViews()
        val section = LayoutInflater.from(context).inflate(
            if (tasks.isEmpty()) R.layout.lenovo_download_tasks_empty else R.layout.lenovo_download_tasks_default,
            host, false)
        host.addView(section)
        val bottom = root.findViewById<View>(R.id.downloadBottomBar)
        bottom.visibility = if (tasks.isEmpty()) View.GONE else View.VISIBLE
        if (tasks.isEmpty()) {
            section.findViewById<View>(R.id.downloadFind).setOnClickListener { onFind() }
            return
        }
        section.findViewById<TextView>(R.id.downloadTaskHeading).text =
            context.getString(R.string.download_task_count, tasks.size)
        val grid = section.findViewById<GridLayout>(R.id.downloadTaskGrid)
        val container = grid.parent as LinearLayout
        while (container.childCount > 1) container.removeViewAt(1)
        val used = minOf(tasks.size, columns)
        (grid.layoutParams as LinearLayout.LayoutParams).weight = used.toFloat()
        if (used < columns) container.addView(Space(context), LinearLayout.LayoutParams(0, 0, (columns-used).toFloat()))
        grid.removeAllViews()
        grid.columnCount = used
        tasks.forEachIndexed { index, task ->
            val cell = LinearLayout(context).apply { orientation = LinearLayout.VERTICAL }
            val item = LayoutInflater.from(context).inflate(R.layout.lenovo_download_task_item, cell, false)
            cell.addView(item)
            grid.addView(cell, GridLayout.LayoutParams().apply {
                width = 0; height = ViewGroup.LayoutParams.WRAP_CONTENT
                columnSpec = GridLayout.spec(index % columns, 1f)
                rowSpec = GridLayout.spec(index / columns)
                setGravity(Gravity.FILL_HORIZONTAL)
            })
            if (index + columns < tasks.size) cell.addView(View(context).apply {
                setBackgroundColor(context.getColorCompat(R.color.ui_basic_line_1))
            }, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,
                context.resources.getDimensionPixelSize(R.dimen.stroke_width).coerceAtLeast(1)).apply {
                marginStart = context.resources.getDimensionPixelSize(R.dimen.download_divider_inset)
                marginEnd = context.resources.getDimensionPixelSize(R.dimen.size_12)
            })
            item.findViewById<ImageView>(R.id.downloadAppIcon).setImageResource(task.icon)
            item.findViewById<TextView>(R.id.downloadAppName).text = task.name
            item.findViewById<TextView>(R.id.downloadAppStatus).text = when(task.state) {
                "paused" -> context.getString(R.string.download_paused)
                "installing" -> context.getString(R.string.download_finished)
                else -> task.bytes
            }
            val button = item.findViewById<FrameLayout>(R.id.downloadProgress)
            val label = when(task.state) {
                "paused" -> context.getString(R.string.download_resume)
                "installing" -> context.getString(R.string.download_installing)
                else -> "\${task.progress.coerceIn(0,100)}%"
            }
            val level = if (task.state == "installing") 0 else task.progress.coerceIn(0,100)*100
            (button.background.mutate() as LayerDrawable).findDrawableByLayerId(android.R.id.progress).level = level
            button.findViewById<TextView>(R.id.downloadProgressText).text = label
            button.findViewById<TextView>(R.id.downloadProgressOnAccent).apply {
                text = label
                post { clipBounds = Rect(0, 0, width*level/10000, height) }
            }
            button.contentDescription = if (task.state == "paused") context.getString(R.string.download_resume) else context.getString(R.string.download_pause)
            button.isEnabled = task.state != "installing" && task.state != "complete"
            button.setOnClickListener { onToggle(task) }
            item.findViewById<View>(R.id.downloadCancel).setOnClickListener { showDelete(task) }
        }
        val actionable = tasks.filter { it.state != "installing" && it.state != "complete" }
        val paused = actionable.isNotEmpty() && actionable.all { it.state == "paused" }
        root.findViewById<Button>(R.id.downloadPauseAll).apply {
            setText(if (tasks.size > 1) {
                if (paused) R.string.download_resume_all else R.string.download_pause_all
            } else if (paused) R.string.download_resume else R.string.download_pause)
            isEnabled = actionable.isNotEmpty()
            setOnClickListener { actionable.filter { (it.state == "paused") == paused }.forEach(onToggle) }
        }
    }
    private fun showDelete(task: Task) {
        val pad = columns > 1
        val dialog = Dialog(context)
        dialog.requestWindowFeature(android.view.Window.FEATURE_NO_TITLE)
        val overlay = LayoutInflater.from(context).inflate(R.layout.lenovo_download_delete_dialog, null)
        overlay.setBackgroundColor(android.graphics.Color.TRANSPARENT)
        dialog.setContentView(overlay)
        dialog.window?.apply {
            setBackgroundDrawableResource(android.R.color.transparent)
            addFlags(WindowManager.LayoutParams.FLAG_DIM_BEHIND)
            val scrim = context.getColorCompat(if (pad) R.color.download_pad_scrim else R.color.ui_advanced_scrim_sheet)
            setDimAmount(android.graphics.Color.alpha(scrim)/255f)
            setLayout(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)
        }
        if (pad && Build.VERSION.SDK_INT >= 31) {
            val blur = context.resources.getDimension(R.dimen.download_dialog_blur)
            root.setRenderEffect(RenderEffect.createBlurEffect(blur,blur,Shader.TileMode.CLAMP))
            dialog.setOnDismissListener { root.setRenderEffect(null) }
        }
        overlay.findViewById<View>(R.id.downloadDialogCancel).setOnClickListener { dialog.dismiss() }
        overlay.findViewById<View>(R.id.downloadDialogConfirm).setOnClickListener {
            dialog.dismiss(); onDelete(task)
        }
        dialog.show()
        dialog.window?.setLayout(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)
    }
    @Suppress("DEPRECATION")
    private fun android.content.Context.getColorCompat(id: Int) = resources.getColor(id)
}
`);

  await buildPageDemo({root,out,tmp,id,screenId:'downloads',title:'下载管理'});
  write('android/AndroidManifest.xml',xml(`<manifest ${ns}/>`));
  write('android/settings.gradle.kts',`pluginManagement { repositories { google(); mavenCentral(); gradlePluginPortal() } }
dependencyResolutionManagement { repositories { google(); mavenCentral() } }
rootProject.name = "download-manager"
`);
  write('android/build.gradle.kts',`plugins { id("com.android.library") version "8.7.3"; id("org.jetbrains.kotlin.android") version "2.0.21" }
android {
    namespace = "com.lenovo.downloadmanager"
    compileSdk = 35
    defaultConfig { minSdk = 21 }
    sourceSets["main"].apply { manifest.srcFile("AndroidManifest.xml"); res.setSrcDirs(listOf("res")); java.setSrcDirs(listOf("kotlin")) }
    compileOptions { sourceCompatibility = JavaVersion.VERSION_17; targetCompatibility = JavaVersion.VERSION_17 }
    kotlinOptions { jvmTarget = "17" }
}
`);
  for(const f of files(path.join(root,'scripts/download-manager-native')))copy(f,'android/'+path.relative(path.join(root,'scripts/download-manager-native'),f));
  fs.chmodSync(path.join(out,'android/gradlew'),0o755);
  const rules=`Phone 360×800dp，Pad 竖屏 800×1280dp、横屏 1280×800dp。Phone 一列，Pad 竖屏两列、横屏三列。任务数 n 小于列数 C 时，背景宽度=内容宽×n/C；n≥C 时满宽，按行填充，空槽保留背景。同列有后续任务才显示分割线。任务默认小红书；多任务为5个；无任务隐藏操作栏。操作栏文字为暂停/继续，多任务为全部暂停/全部继续。滚动容器尾留白=底部固定壳层+48dp（h_l1）。仅猜你喜欢和热门下载两个货架。Pad 删除弹窗居中，480×185dp，按钮左右并排等宽、边距20dp；Phone 底部弹窗。Pad 模糊12dp并压暗25%；Android 12以下降级为压暗，具体限制见 XML_RESTORATION。`;
  const docs={
    'README.md':`# 下载管理 · 标准原生代码与离线内容 Demo\n\n${id} / ${name}\n\n## 离线 Demo\n直接双击 demo/index.html（file 协议），脚本、CSS、矢量和图片全部内嵌，无网络、模块加载或源项目依赖。默认三画板平铺；工具栏支持单视口、深浅色、0/1/2/5任务切换。phone.html、pad-portrait.html、pad-landscape.html 为独立入口，同样自包含。\n\n画板仅保留下载管理内容与业务操作条；不包含状态栏、宿主顶栏、系统手势条。暂停/继续、取消/确认删除是页面内交互。推荐安装、更多、发现更多交给宿主业务接入。\n\n机器可读规范在 manifest/spec.json，根目录 spec.json 为兼容镜像；文件指纹在 DELIVERY_MANIFEST.json。\n\n## Android\nandroid/ 是独立 Android Library 工程，Gradle Wrapper 8.9、AGP 8.7.3、Kotlin 2.0.21、compileSdk 35、minSdk 21，JDK 17。配置本机 SDK 后在 android/ 执行 ./gradlew assembleRelease；首次构建需联网获取 Gradle 和 Maven 依赖，离线 Demo 不需联网。本次已构建的 AAR 位于 android/artifacts/，编译记录见 docs/NATIVE_COMPILE.json。直接引用 AAR 时宿主还需声明 implementation("org.jetbrains.kotlin:kotlin-stdlib:2.0.21")；以源码模块接入时由 Kotlin 插件管理该依赖。也可将 res/、kotlin/ 合入现有宿主工程。\n\n原生入口为 res/layout/lenovo_v2_download_manager.xml，容器编排标题、内容与业务操作条；纯内容布局为 lenovo_v2_download_manager_content.xml。三种限定布局及 values-night 分离。tokens/code.xml 是来源快照，不要再合并为第二份资源。\n\n字体 HYQiHei 不随包分发；系统会回退字体，宿主如需品牌字体须提供已授权资源并替换字体别名。验收状态见 VALIDATION.json；编译通过不等于真机视觉验收。`,
    'ADAPTATION_RULES.md':`# 适配规则\n\ngroup_type_code: ${id}\ngroup_type_name: ${name}\n\n${rules}\n\n内容层不绘制系统状态栏或手势条，不为宿主顶栏预留空间。宿主框架在容器层放置标题和内容；业务底栏归模块，末尾留白取业务底栏+h_l1。layout 默认 Phone，layout-sw600dp 为 Pad 竖屏，layout-sw600dp-land 为 Pad 横屏；浅深色通过 values / values-night 自动覆盖。`,
    'CHANGELOG.md':`# 变更记录\n\n${timestamp}\n\n按 Native Code Generation / Export & Distribution 标准重做：内容与壳层隔离；单文件离线 Demo、三画板平铺和视口/主题/任务切换；所有图标嵌入；真实 PNG 重编码；Vector Drawable、Selector、Styles；标准 Android Library 与 Gradle Wrapper；编译及完整性验证。`,
    'docs/IMPLEMENTATION.md':`# 实现契约\n\n${id} / ${name}\n\n容器层：lenovo_v2_download_manager.xml，仅编排标题、内容、业务操作条和渐隐。内容层：lenovo_v2_download_manager_content.xml，复用任务项、空态、猜你喜欢、热门下载。宿主负责系统安全区和下载服务。\n\nDownloadManagerBinder.submit(List<Task>) 输入 id/name/icon/state/progress/bytes。state=waiting/downloading/paused/failed/downloaded/installing；installed或deleted从任务列表移出。旧样例complete仅表示下载完成待安装，不等同于安装成功。onToggle/onDelete 回调接下载服务，服务发布新列表后重新 submit，并把同一数据同步“我的”入口。onFind/onBack 交宿主。安装中/完成不参与暂停操作。删除确认后才回调；取消不改数据。\n\nDemo 使用当前 DeviceScreen 和登记数据，构建期仅裁掉全局壳层；未另写任务卡。业务操作条保留，系统手势条和顶栏在编译期移除，滚动区域从内容顶部开始。`,
    'docs/REFERENCES.md':`# 溯源\n\n模块: ${id} / ${name}\nFigma: https://www.figma.com/design/JakQ1Sd8r5p7GmDxsX2CyR?node-id=312-67380\nPhone: 5759:180289、5783:182400、5778:181248；空态5783:182794；Pad: 5846:243713、5832:184377、5945:136233。单/双任务占宽采用最后确认的 n/C 规则。\n\nDemo 源: src/device-preview.jsx / src/main.jsx / src/screens/index.js；Token 源: generated/android/code.xml、component-resources.xml。Vector Drawable 从仓库 ic_close_outline.svg、ic_chevron-left_outline.svg 的原路径转换；图片来自 public/device-preview/downloads，Android 输出统一 PNG 编码，Demo 使用 Data URI。Gradle Wrapper 来自 Gradle v8.9.0 官方源，分发校验值随 properties 固定。`,
    'docs/VISUAL_ACCEPTANCE.md':`# 验收清单\n\n构建自动检查 XML 语法、引用闭合、模块隔离、ZIP。编译和浏览器验收由单独报告记录实际结果，未运行的项目不得写成通过。\n\n检查目标：纯内容 DOM 无系统状态栏/顶栏/手势条；三画板平铺与单视口；浅深色；0/1/2/5任务；暂停/继续；删除取消/确认/最后项删除；分割线与占宽；滚动尾留白；图片均为内嵌且完整；无子资源网络请求。\n\nAndroid 视觉需目标设备截图验收，不以 aapt2 或 Kotlin 编译替代。字体若无宿主授权资源会回退。`,
    'docs/XML_RESTORATION.md':`# 原生接入与还原\n\n1. 在 android/ 配置 SDK（local.properties 的 sdk.dir 或标准 Android SDK 环境），JDK17 下运行 ./gradlew assembleRelease，输出 AAR。或合入 res/ 和 kotlin/ 并调整 namespace / R。不要重复导入 tokens/code.xml。\n2. setContentView(R.layout.lenovo_v2_download_manager)，把根容器传入 DownloadManagerBinder，接下载服务并 submit 数据。若只嵌入内容层，标题与业务底栏由宿主组合，给绑定器传含这些插槽的根容器。系统状态栏、安全区与手势条由宿主处理。\n3. 静态 tasks_default/multiple/empty 供预览；运行时 Binder 按任务数占列宽、逐项绑定真实数据和分割线。配置变化使用当前限定资源重新提交同一列表。\n4. Pad API31+ 用 RenderEffect 模糊被遮挡内容，关闭后清除；API21-30 仅压暗，宿主如已有跨版本模糊方案可替换。Phone 底部弹窗、Pad 居中。\n5. 业务底栏与尾留白来自既有 token，内容不重复保留宿主顶栏 inset。授权字体须宿主提供；默认回退系统字体。\n6. 首次 Gradle 构建需要网络依赖，构建不需要 Figma 或设计站点。VALIDATION.json 区分语法、资源链接、Kotlin 编译、Gradle 构建与真机视觉验证。`,
  };
  for(const [p,value]of Object.entries(docs))write(p,value+'\n');
  const spec={horizontalRule:'docs/GLOBAL_CARD_RULE.md',id,version:'1.0.0',group_type_code:id,group_type_name:name,name:'下载管理',generatedAt:timestamp,androidLayout:`${res}/layout/lenovo_v2_download_manager.xml`,layoutDependencies:['lenovo_list_section_title_bar','lenovo_v2_download_manager_content','lenovo_download_task_item','lenovo_download_bottom_bar','lenovo_download_delete_dialog','lenovo_download_tasks_default','lenovo_download_tasks_multiple','lenovo_download_tasks_empty','lenovo_download_recommendations','lenovo_download_hot'],boards:[{frame:'phone',width:360,height:800,columns:1},{frame:'pad-portrait',width:800,height:1280,columns:2},{frame:'pad-landscape',width:1280,height:800,columns:3}],themes:['light','dark'],states:{default:1,multiple:5,empty:0},variants:{taskHeight:dp('h_xl'),icon:dp('size_50'),progressWidth:dp('mw_button_m3'),progressHeight:dp('h_m2'),padDialogWidth:480,padDialogHeight:185},rules,tokenSources:['generated/android/code.xml','generated/android/component-resources.xml'],demo:{entry:'demo/index.html',pages:{phone:'demo/phone.html','pad-portrait':'demo/pad-portrait.html','pad-landscape':'demo/pad-landscape.html'},parameters:{theme:['light','dark'],state:['default','two','multiple','empty']},source:'src/device-preview.jsx'},nativeDependencies:[{id:'org.jetbrains.kotlin:kotlin-stdlib',version:'2.0.21'}],minSdk:21,blurMinSdk:31};
  write('spec.json',JSON.stringify(spec,null,2)+'\n');
  // XML 语法 + 文件/资源闭合，既有系统 android 资源不在本模块重复定义。
  const allXml=files(path.join(out,res)).filter(f=>f.endsWith('.xml'));
  allXml.forEach(f=>execFileSync('xmllint',['--noout',f]));
  const definitions=new Set();
  for(const f of files(path.join(out,res))){
    const folder=path.basename(path.dirname(f)).split('-')[0];
    if(folder!=='values')definitions.add(`${folder}/${path.basename(f,path.extname(f))}`);
    if(f.endsWith('.xml')) {
      const source=fs.readFileSync(f,'utf8');
      for(const m of source.matchAll(/<(color|dimen|string|integer|bool|style) name="([^"]+)"/g))definitions.add(`${m[1]}/${m[2]}`);
      for(const m of source.matchAll(/@\+id\/([a-zA-Z0-9_]+)/g))definitions.add(`id/${m[1]}`);
    }
  }
  const missing=[];
  for(const f of allXml)for(const m of fs.readFileSync(f,'utf8').matchAll(/@(?!android:|\+)([a-z]+)\/([a-zA-Z0-9_.]+)/g))if(!definitions.has(`${m[1]}/${m[2]}`))missing.push(`${path.relative(out,f)}: ${m[0]}`);
  if(missing.length)throw new Error('Android 资源缺失:\n'+missing.join('\n'));
  write('VALIDATION.json',JSON.stringify({generatedAt:timestamp,xmlFiles:allXml.length,xmllint:true,resourceClosure:true,moduleIsolation:true,androidSdkCompilation:'not_run',kotlinCompilation:'not_run',browserAcceptance:'pending'},null,2)+'\n');
  writeScopedGlobalRule(root,out,id,name);
  copy(path.join(root,'../../05-docs/delivery-package-standard.md'),'docs/DELIVERY_STANDARD.md');
  const nativeReport=verifyNative(out);
  write('docs/NATIVE_COMPILE.json',JSON.stringify(nativeReport,null,2)+'\n');
  if(nativeReport.aar){spec.nativeArtifact=nativeReport.aar;write('spec.json',JSON.stringify(spec,null,2)+'\n');}
  const validation=JSON.parse(fs.readFileSync(path.join(out,'VALIDATION.json'),'utf8'));
  validation.androidSdkCompilation=nativeReport.aapt2Link; validation.kotlinCompilation=nativeReport.kotlinCompile; validation.gradleAarBuild=nativeReport.gradleAarBuild;
  validation.offlineDemo={format:'inline-classic-iife',networkDependencies:0,fileProtocolBrowserTest:'blocked_by_browser_tool_policy'};
  write('VALIDATION.json',JSON.stringify(validation,null,2)+'\n');
  for(const f of files(out).filter(f=>/\.(html|xml|json|md|kt|kts)$/.test(f))) {
    const other=[...fs.readFileSync(f,'utf8').matchAll(/\bv2_[a-z0-9_]+/g)].map(m=>m[0]).filter(v=>v!==id);
    if(other.length)throw new Error('交付包混入其他模块: '+path.relative(out,f)+' '+other.join(','));
  }
  copy(path.join(out,'spec.json'),'manifest/spec.json');
  const list=files(out).map(f=>path.relative(out,f).split(path.sep).join('/')).concat('DELIVERY_MANIFEST.json').sort();
  write('DELIVERY_MANIFEST.json',JSON.stringify({package:id,version:'1.0.0',group_type_code:id,group_type_name:name,generatedAt:timestamp,androidLayout:spec.androidLayout,files:list,sha256:Object.fromEntries(files(out).map(f=>[path.relative(out,f).split(path.sep).join('/'),crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex')]))},null,2)+'\n');
  const zip=path.join(root,'generated/packages',id+'.zip'); fs.rmSync(zip,{force:true});execFileSync('zip',['-qr',zip,id],{cwd:path.dirname(out)});execFileSync('unzip',['-t',zip],{stdio:'pipe'});
  console.log(JSON.stringify({ok:true,package:zip,bytes:fs.statSync(zip).size,xmlFiles:allXml.length,files:list.length}));
} finally { fs.rmSync(tmp,{recursive:true,force:true}); }
