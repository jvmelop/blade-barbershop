import React from 'react'
import { act, create } from 'react-test-renderer'
import { describe, expect, it, jest } from '@jest/globals'
import { Pressable } from 'react-native'
import useScheduling from '../data/hooks/useScheduling'
import Summary from './Summary'

jest.mock('react-native', () => {
  const React = jest.requireActual('react') as typeof import('react')

  return {
    View: ({ children, ...props }: { children: React.ReactNode }) =>
      React.createElement('view', props, children),
    Text: ({ children, ...props }: { children: React.ReactNode }) =>
      React.createElement('text', props, children),
    Pressable: ({ children, onPress, ...props }: { children: React.ReactNode; onPress: () => void }) =>
      React.createElement('pressable', { ...props, onPress }, children),
    StyleSheet: { create: (styles: object) => styles },
  }
})

jest.mock('../data/hooks/useScheduling', () => ({
  __esModule: true,
  default: jest.fn(),
}))

const mockedUseScheduling = jest.mocked(useScheduling)

describe('Summary', () => {
  it('returns to the existing Home tab after scheduling completes', async () => {
    const schedule = jest.fn<() => Promise<void>>().mockResolvedValue(undefined)
    const navigation = {
      navigate: jest.fn(),
      popTo: jest.fn(),
    }

    const scheduling = {
      professional: null,
      services: [],
      dateTime: new Date('2026-12-01T12:00:00.000Z'),
      busyTimes: [],
      totalDuration: () => '0h 0m',
      totalPrice: () => 0,
      numberSlots: () => 0,
      selectProfessional: jest.fn(),
      selectServices: jest.fn(),
      selectDate: jest.fn(),
      schedule,
    }
    mockedUseScheduling.mockReturnValue(scheduling as ReturnType<typeof useScheduling>)

    let renderer!: ReturnType<typeof create>
    await act(async () => {
      renderer = create(<Summary navigation={navigation as never} />)
    })

    const finishButton = renderer.root.findByType(Pressable)

    await act(async () => {
      await finishButton.props.onPress()
    })

    expect(schedule).toHaveBeenCalledTimes(1)
    expect(navigation.popTo).toHaveBeenCalledWith('Main', { screen: 'Home' })
  })
})
