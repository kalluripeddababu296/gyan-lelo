import { Component, type ReactNode } from 'react'
export default class ErrorBoundary extends Component<{children:ReactNode},{err:Error|null}>{
 state={err:null as Error|null}
 static getDerivedStateFromError(err:Error){return{err}}
 render(){
  if(!this.state.err) return this.props.children
  return(<main role="alert" className="mx-auto max-w-xl p-8"><div className="clay p-6"><h1 className="text-2xl">Something went wrong on this page</h1>
   <p className="mt-2 text-sm text-mute">Copy the message below and share it so it can be fixed.</p>
   <pre className="mt-4 overflow-auto rounded-2xl bg-bg p-4 text-xs">{String(this.state.err.stack||this.state.err.message)}</pre>
   <a href="/app" className="clay-btn mt-4">Back to dashboard</a></div></main>)}}
