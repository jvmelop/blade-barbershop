import type { NavigatorScreenParams } from '@react-navigation/native'

export type MainTabParamList = {
  Home: undefined
  Scheduling: undefined
  User: undefined
}

export type RootStackParamList = {
  Register: undefined
  Main: NavigatorScreenParams<MainTabParamList> | undefined
  Summary: undefined
}
