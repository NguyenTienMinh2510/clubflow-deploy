import campaign from './campaign.js'
import common from './common.js'
import publicPages from './public.js'
import review from './review.js'
import server, { patterns } from './server.js'

export { patterns }
export const vi = { ...server, ...campaign, ...review, ...publicPages, ...common }
