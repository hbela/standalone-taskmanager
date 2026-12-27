/* global afterEach, beforeEach, describe, expect, it, jest */

import React from 'react';
import { Alert } from 'react-native';
import renderer, { act } from 'react-test-renderer';
import DictationButton from '../../components/DictationButton';
import de from '../../translations/de.json';
import en from '../../translations/en.json';
import fr from '../../translations/fr.json';
import hu from '../../translations/hu.json';

let mockTexts;
const mockT = (key) => key.split('.').reduce((node, part) => node?.[part], mockTexts);
jest.mock('../../hooks/useTranslation', () => ({
  useTranslation: () => ({ t: mockT, locale: 'en' }),
}));

jest.mock('react-native-paper', () => ({
  ActivityIndicator: 'ActivityIndicator',
  Text: 'Text',
  TouchableRipple: 'TouchableRipple',
  useTheme: () => ({ colors: {} }),
}));

const mockListeners = {};
const mockSpeech = {
  requestSpeechRecognizerPermissionsAsync: jest.fn(async () => ({ status: 'granted' })),
  start: jest.fn(),
  stop: jest.fn(),
  abort: jest.fn(),
};
jest.mock('expo-speech-recognition', () => {
  const { useEffect } = require('react');
  return {
    get ExpoSpeechRecognitionModule() {
      return mockSpeech;
    },
    useSpeechRecognitionEvent: (name, listener) => {
      useEffect(() => {
        mockListeners[name] = mockListeners[name] ?? new Set();
        mockListeners[name].add(listener);
        return () => mockListeners[name].delete(listener);
      });
    },
  };
});

let tree;

async function setup(ids = ['title']) {
  const onComplete = Object.fromEntries(ids.map((id) => [id, jest.fn()]));
  await act(async () => {
    tree = renderer.create(
      <>
        {ids.map((id) => (
          <DictationButton key={id} id={id} onDictationComplete={onComplete[id]} />
        ))}
      </>
    );
  });
  const button = (index) => tree.root.findAllByType('TouchableRipple')[index];
  return {
    onComplete,
    press: (index = 0) => act(async () => button(index).props.onPressIn()),
    release: (index = 0) => act(async () => button(index).props.onPressOut()),
    screen: () => JSON.stringify(tree.toJSON()),
  };
}

const emit = (name, event = {}) => act(() => [...mockListeners[name]].forEach((listener) => listener(event)));
const result = (transcript, isFinal) => emit('result', { results: [{ transcript }], isFinal });
const wait = (ms) => act(() => jest.advanceTimersByTime(ms));

beforeEach(() => {
  mockTexts = en;
  jest.useFakeTimers();
  jest.clearAllMocks();
  jest.spyOn(console, 'log').mockImplementation(() => {});
  jest.spyOn(console, 'error').mockImplementation(() => {});
  jest.spyOn(Alert, 'alert').mockImplementation(() => {});
});

afterEach(() => {
  act(() => tree.unmount());
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe('DictationButton', () => {
  it.each([
    ['en-US', en],
    ['hu-HU', hu],
    ['fr-FR', fr],
    ['de-DE', de],
  ])('listens in %s and has a message for silence', async (lang, texts) => {
    mockTexts = texts;
    const field = await setup();
    await field.press();
    expect(mockSpeech.start).toHaveBeenCalledWith({ lang, interimResults: true });

    emit('error', { error: 'no-speech' });
    expect(texts.dictation.noSpeech).toBeTruthy();
    expect(field.screen()).toContain(texts.dictation.noSpeech);
  });

  it('keeps listening for a moment after release', async () => {
    const field = await setup();
    await field.press();
    await field.release();
    wait(500);
    expect(mockSpeech.stop).not.toHaveBeenCalled();
    expect(field.screen()).toContain(en.dictation.listening);
    wait(500);
    expect(mockSpeech.stop).toHaveBeenCalledTimes(1);
  });

  it('shows words while speaking and completes once with the final text', async () => {
    const field = await setup();
    await field.press();
    result('buy', false);
    expect(field.screen()).toContain('buy');
    expect(field.onComplete.title).not.toHaveBeenCalled();
    result('buy milk', true);
    emit('end');
    expect(field.onComplete.title.mock.calls).toEqual([['buy milk']]);
    expect(field.screen()).toContain(en.dictation.holdToTalk);
    expect(field.screen()).not.toContain(en.dictation.noSpeech);
  });

  it('uses the words heard so far when no final text arrives', async () => {
    const field = await setup();
    await field.press();
    result('buy milk', false);
    emit('error', { error: 'no-speech' });
    emit('end');
    expect(field.onComplete.title.mock.calls).toEqual([['buy milk']]);
    expect(field.screen()).not.toContain(en.dictation.noSpeech);
  });

  it.each(['no-speech', 'speech-timeout'])('shows a hint after %s until the next press', async (error) => {
    const field = await setup();
    await field.press();
    emit('error', { error });
    emit('end');
    expect(field.onComplete.title).not.toHaveBeenCalled();
    expect(Alert.alert).not.toHaveBeenCalled();
    expect(field.screen()).toContain(en.dictation.noSpeech);
    await field.press();
    expect(field.screen()).not.toContain(en.dictation.noSpeech);
  });

  it('shows a hint when listening ends without a result or an error', async () => {
    const field = await setup();
    await field.press();
    result('', true);
    emit('end');
    expect(field.onComplete.title).not.toHaveBeenCalled();
    expect(field.screen()).toContain(en.dictation.noSpeech);
  });

  it('still shows an alert for other errors', async () => {
    const field = await setup();
    await field.press();
    emit('error', { error: 'network' });
    expect(Alert.alert).toHaveBeenCalledTimes(1);
    expect(field.screen()).toContain(en.dictation.holdToTalk);
  });

  it('does not stop a new recording with an old release', async () => {
    const field = await setup();
    await field.press();
    await field.release();
    wait(500);
    await field.press();
    wait(2000);
    expect(mockSpeech.stop).not.toHaveBeenCalled();
  });

  it('does not stop or fill another field', async () => {
    const field = await setup(['title', 'comment']);
    await field.press(0);
    await field.release(0);
    await field.press(1);
    wait(2000);
    expect(mockSpeech.stop).not.toHaveBeenCalled();
    result('hello', true);
    emit('end');
    expect(field.onComplete.title).not.toHaveBeenCalled();
    expect(field.onComplete.comment.mock.calls).toEqual([['hello']]);
    expect(field.screen()).not.toContain(en.dictation.listening);
  });

  it('turns the microphone off when the screen closes', async () => {
    const field = await setup();
    await field.press();
    await field.release();
    act(() => tree.unmount());
    expect(mockSpeech.abort).toHaveBeenCalledTimes(1);
    wait(2000);
    expect(mockSpeech.stop).not.toHaveBeenCalled();
  });
});
