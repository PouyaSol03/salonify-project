const SPLASH_COMPLETED_KEY = 'zibastar_splash_completed'
const SPLASH_STEP_KEY = 'zibastar_splash_step'
const AUTH_KEY = 'zibastar_authenticated'

// Check if all splash screens have been completed
export function isSplashCompleted(): boolean {
  return localStorage.getItem(SPLASH_COMPLETED_KEY) === 'true'
}

// Mark all splash screens as completed
export function markSplashCompleted(): void {
  localStorage.setItem(SPLASH_COMPLETED_KEY, 'true')
  localStorage.removeItem(SPLASH_STEP_KEY) // Clean up step tracking
}

// Get the last completed splash step (0 means none completed)
export function getLastCompletedStep(): number {
  const step = localStorage.getItem(SPLASH_STEP_KEY)
  return step ? parseInt(step, 10) : 0
}

// Mark a splash step as completed
export function markStepCompleted(step: number): void {
  localStorage.setItem(SPLASH_STEP_KEY, step.toString())
}

// Check if user is authenticated
export function isAuthenticated(): boolean {
  return localStorage.getItem(AUTH_KEY) === 'true'
}

// Get the next splash route based on progress
export function getNextSplashRoute(): string {
  if (isSplashCompleted()) {
    // Check if user is authenticated
    if (isAuthenticated()) {
      return '/home'
    }
    return '/signin/user-type'
  }
  
  const lastStep = getLastCompletedStep()
  
  if (lastStep === 0) return '/splash-1'
  if (lastStep === 1) return '/splash-2'
  if (lastStep === 2) return '/splash-3'
  
  return '/signin/user-type'
}

// Get initial route for app startup
export function getInitialRoute(): string {
  if (!isSplashCompleted()) {
    return getNextSplashRoute()
  }
  
  if (!isAuthenticated()) {
    return '/signin/user-type'
  }
  
  return '/home'
}
