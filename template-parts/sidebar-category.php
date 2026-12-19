<?php
if (!defined('ABSPATH')) { exit; }
$category = get_category(absint(dh_opt('sidebar_category')));
if (!$category || is_wp_error($category)) {
    $categories = get_categories(['hide_empty' => true, 'hierarchical' => false, 'orderby' => 'count', 'order' => 'DESC', 'number' => 1]);
    $category = $categories[0] ?? null;
}
if (!$category) { return; }
$articles = new WP_Query([
    'post_type' => 'post', 'post_status' => 'publish', 'cat' => $category->term_id,
    'posts_per_page' => max(1, min(10, absint(dh_opt('sidebar_category_count')))),
    'orderby' => 'date', 'order' => 'DESC', 'ignore_sticky_posts' => true, 'no_found_rows' => true,
]);
?>
<section class="sidebar-section sidebar-category" aria-labelledby="sidebar-category-title">
    <div class="section-heading">
        <h2 id="sidebar-category-title"><?php echo esc_html($category->name); ?></h2>
        <a class="sidebar-category-more" href="<?php echo esc_url(get_category_link($category)); ?>" aria-label="<?php echo esc_attr('查看全部' . $category->name . '文章'); ?>">查看全部 →</a>
    </div>
    <?php if ($articles->posts): ?>
        <ul class="sidebar-category-cards">
            <?php foreach ($articles->posts as $article): ?>
                <li>
                    <a class="sidebar-category-link" href="<?php echo esc_url(get_permalink($article)); ?>">
                        <article>
                            <?php echo get_the_post_thumbnail($article, 'medium', ['alt' => '', 'sizes' => '300px']); ?>
                            <header>
                                <h3><?php echo esc_html(get_the_title($article) ?: '无标题'); ?></h3>
                                <time datetime="<?php echo esc_attr(get_the_date(DATE_W3C, $article)); ?>"><?php echo esc_html(get_the_date('Y-m-d', $article)); ?></time>
                            </header>
                        </article>
                    </a>
                </li>
            <?php endforeach; ?>
        </ul>
    <?php else: ?>
        <p class="sidebar-category-empty">此分类暂无文章。</p>
    <?php endif; ?>
</section>
