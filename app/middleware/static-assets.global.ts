const ASSET_PATH_RE = /^\/(assets|images|data)\//
const ASSET_EXT_RE = /\.(pdf|doc|docx|xls|xlsx|csv|zip|png|jpe?g|gif|webp|avif|svg|mp4|mp3)$/i

export default defineNuxtRouteMiddleware((to) => {
  const target = to.path || ''
  const isStaticAssetRoute = ASSET_PATH_RE.test(target) || ASSET_EXT_RE.test(target)

  if (!isStaticAssetRoute) {
    return
  }

  // On the server an existing file is served before the app runs, so reaching this point means
  // the file is missing. Redirecting would send the browser straight back here in a loop.
  if (import.meta.server) {
    return abortNavigation(createError({ statusCode: 404, statusMessage: 'File not found' }))
  }

  // Force a full document request for static assets instead of SPA navigation.
  return navigateTo(to.fullPath, { external: true })
})
