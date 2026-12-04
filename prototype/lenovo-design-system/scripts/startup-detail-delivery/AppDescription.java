package com.lenovo.delivery.pagestates;

import android.content.Context;
import android.text.Layout;
import android.text.TextUtils;
import android.util.AttributeSet;
import android.view.View;
import android.view.ViewGroup;
import android.widget.ImageButton;
import android.widget.TextView;

/** Inflate delivery_app_description and supply the app description from the host. */
public final class AppDescription extends ViewGroup {
    private TextView text;
    private ImageButton toggle;
    private boolean expanded;
    private int textTop, buttonLeft, buttonTop;

    public AppDescription(Context context, AttributeSet attrs) {
        super(context, attrs);
    }

    @Override protected void onFinishInflate() {
        super.onFinishInflate();
        text = findViewById(R.id.delivery_description_text);
        toggle = findViewById(R.id.delivery_description_toggle);
        text.setLineHeight(Math.round(text.getTextSize() * 1.5f));
        toggle.setOnClickListener(view -> setExpanded(!expanded));
        setDescription("");
    }

    public void setDescription(CharSequence description) {
        text.setText(TextUtils.concat(getContext().getText(R.string.delivery_description_prefix),
            description == null ? "" : description));
        setExpanded(false);
    }

    public boolean isExpanded() {
        return expanded;
    }

    public void setExpanded(boolean value) {
        expanded = value;
        text.setSingleLine(!value);
        text.setEllipsize(value ? null : TextUtils.TruncateAt.END);
        toggle.setContentDescription(getContext().getText(value
            ? R.string.delivery_description_collapse : R.string.delivery_description_expand));
        toggle.setRotation(value ? 180f : 0f);
        requestLayout();
    }

    @Override protected void onMeasure(int widthSpec, int heightSpec) {
        int width = MeasureSpec.getSize(widthSpec);
        int contentWidth = Math.max(0, width - getPaddingLeft() - getPaddingRight());
        int size = getResources().getDimensionPixelSize(R.dimen.delivery_description_button);
        int gap = getResources().getDimensionPixelSize(R.dimen.delivery_description_gap);
        CharSequence singleLine = text.getTransformationMethod() == null ? text.getText()
            : text.getTransformationMethod().getTransformation(text.getText(), text);
        boolean showButton = expanded || Layout.getDesiredWidth(singleLine, text.getPaint()) > contentWidth;
        toggle.setVisibility(showButton ? VISIBLE : GONE);
        if (showButton) toggle.measure(exact(size), exact(size));

        int textWidth = expanded || !showButton ? contentWidth : Math.max(0, contentWidth - size - gap);
        text.measure(exact(textWidth), MeasureSpec.makeMeasureSpec(0, MeasureSpec.UNSPECIFIED));
        int bodyHeight = text.getMeasuredHeight();
        textTop = getPaddingTop();
        buttonLeft = width - getPaddingRight() - size;
        buttonTop = getPaddingTop();
        if (expanded) {
            Layout layout = text.getLayout();
            int last = layout.getLineCount() - 1;
            if (last >= 0 && contentWidth - layout.getLineRight(last) >= size + gap) {
                buttonTop += Math.max(0, (layout.getLineTop(last) + layout.getLineBottom(last) - size) / 2);
                bodyHeight = Math.max(bodyHeight, buttonTop - getPaddingTop() + size);
            } else {
                buttonTop += bodyHeight + gap;
                bodyHeight += gap + size;
            }
        } else if (showButton) {
            bodyHeight = Math.max(bodyHeight, size);
            textTop += (bodyHeight - text.getMeasuredHeight()) / 2;
            buttonTop += (bodyHeight - size) / 2;
        }
        setMeasuredDimension(width, resolveSize(getPaddingTop() + bodyHeight + getPaddingBottom(), heightSpec));
    }

    @Override protected void onLayout(boolean changed, int left, int top, int right, int bottom) {
        int textLeft = getPaddingLeft();
        text.layout(textLeft, textTop, textLeft + text.getMeasuredWidth(), textTop + text.getMeasuredHeight());
        if (toggle.getVisibility() == VISIBLE) {
            toggle.layout(buttonLeft, buttonTop, buttonLeft + toggle.getMeasuredWidth(), buttonTop + toggle.getMeasuredHeight());
        }
    }

    private static int exact(int size) {
        return MeasureSpec.makeMeasureSpec(size, MeasureSpec.EXACTLY);
    }
}
