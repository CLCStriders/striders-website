// Every news post, newest first. The news list and the archives share the key, so a page
// fetches the posts once. Only the fields the lists need: loading full post bodies made
// the /news and home page payloads several megabytes.
export const useNewsPosts = () => useAsyncData('news-posts', async () => {
  const posts: NewsPost[] = await queryCollection('content')
    .where('path', 'LIKE', '/news/%')
    .select('path', 'title', 'meta')
    .all()
  return posts.sort((a, b) => postDate(b.path).localeCompare(postDate(a.path)))
})
