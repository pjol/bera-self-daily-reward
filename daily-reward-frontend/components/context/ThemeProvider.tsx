"use client"

import { createTheme, ThemeProvider } from '@mui/material/styles'
import { ReactNode } from 'react'

const customTheme = createTheme()

const Provider = ({ children }: { children: ReactNode }) => {
  return <ThemeProvider theme={customTheme}>{children}</ThemeProvider>
}

export default Provider
