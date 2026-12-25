import { createFeatureFlagsHandlerFromEnv } from '../server/featureFlagsHandler.js'

export default createFeatureFlagsHandlerFromEnv(process.env)
