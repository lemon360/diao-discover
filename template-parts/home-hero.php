<?php
if (!defined('ABSPATH')) { exit; }

$story = null;
if (dh_opt('hero_article_enabled')) {
    $category_id = absint(dh_opt('hero_category'));
    $category = $category_id ? get_category($category_id) : get_term_by('name', '每日一游', 'category');
    if ($category && !is_wp_error($category)) {
        $latest = get_posts([
            'post_type' => 'post',
            'post_status' => 'publish',
            'has_password' => false,
            'cat' => $category->term_id,
            'posts_per_page' => 1,
            'orderby' => ['date' => 'DESC', 'ID' => 'DESC'],
            'suppress_filters' => false,
        ]);
        $story = $latest[0] ?? null;
    }
}
if (!$story): ?>
<section class="hero"><div class="hero-copy"><?php if (dh_opt('announcement')): ?><div class="hero-eyebrow"><span></span><?php echo esc_html(dh_opt('announcement')); ?></div><?php endif; ?><h1><?php echo esc_html(dh_opt('hero_title')); ?></h1><p><?php echo esc_html(dh_opt('hero_text')); ?></p><div class="hero-bottom"><span class="tiny-code">&lt;/&gt;</span><span>好用 · 免费 · 开放</span><span class="hero-line"></span><small>CURATED WITH CURIOSITY</small></div></div><div class="hero-art" aria-hidden="true"><span class="orbit orbit-one"></span><span class="orbit orbit-two"></span><span class="hero-code">&lt;/&gt;</span><i class="art-star">✦</i><b class="art-dot"></b></div></section>
<?php return; endif;
$cover = get_the_post_thumbnail($story, 'medium_large', [
    'alt' => '', 'loading' => 'eager', 'fetchpriority' => 'high',
    'sizes' => '(max-width: 680px) 100vw, 400px',
]);
$summary = wp_html_excerpt(wp_strip_all_tags(dh_summary($story->ID)), 95, '…');
?>
<article class="home-story">
    <?php if ($cover): ?>
        <?php echo $cover; ?>
    <?php endif; ?>
    <div class="home-story-copy">
        <div class="home-story-meta">
            <span><?php echo dh_icon('spark'); ?><?php echo esc_html($category->name); ?></span>
            <time datetime="<?php echo esc_attr(get_the_date('Y-m-d', $story)); ?>"><?php echo esc_html(get_the_date('Y.m.d', $story)); ?></time>
        </div>
        <h1><a href="<?php echo esc_url(get_permalink($story)); ?>"><?php echo esc_html(get_the_title($story) ?: '阅读文章'); ?></a></h1>
        <?php if ($summary !== ''): ?><p><?php echo esc_html($summary); ?></p><?php endif; ?>
        <div class="home-story-actions">
            <span class="button">阅读介绍 <?php echo dh_icon('arrow'); ?></span>
            <a href="<?php echo esc_url(get_category_link($category)); ?>">往期回顾</a>
        </div>
    </div>
</article>
