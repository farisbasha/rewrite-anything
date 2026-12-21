// The first module of the bundle (index.ts imports it before expo-router/entry): the frozen clock and the seeded
// Math.random of the web driver (determinism.01, .02) must be in place before any app module computes a date at
// import time (BudgetFormModal's and RecurringFormModal's EMPTY forms do). Test builds only: no-op without the variables.
import { installDeterminism } from './determinism'

installDeterminism()
