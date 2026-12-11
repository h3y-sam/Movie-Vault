'use client';

import { Toast } from '@heroui/react';

export default function HeroUIToastProvider() {
  return <Toast.Provider placement="bottom end" />;
}
