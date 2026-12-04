package com.lenovo.delivery.searchcollapse;

import android.animation.Animator;
import android.animation.AnimatorListenerAdapter;
import android.animation.AnimatorInflater;
import android.animation.ObjectAnimator;
import android.view.View;

public final class SearchCollapse {
    private Animator running;

    public void close(View panel, boolean reduceMotion, Runnable restoreSource) {
        if (running != null || panel.getVisibility() != View.VISIBLE) return;
        if (reduceMotion) {
            panel.setVisibility(View.GONE);
            restoreSource.run();
            return;
        }
        ObjectAnimator fade = (ObjectAnimator) AnimatorInflater.loadAnimator(
            panel.getContext(), R.animator.pad_search_collapse);
        running = fade;
        fade.setTarget(panel);
        fade.addListener(new AnimatorListenerAdapter() {
            @Override public void onAnimationEnd(Animator animation) {
                panel.setVisibility(View.GONE);
                panel.setAlpha(1f);
                running = null;
                restoreSource.run();
            }
        });
        fade.start();
    }
}
