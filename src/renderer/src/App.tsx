import { useState } from 'react'
import CodeEditor from './components/CodeEditor'

const CODE_DE_DEPART = 'print("Bonjour PyLand")\n'

function App(): React.JSX.Element {
  const [code, setCode] = useState(CODE_DE_DEPART)

  return (
    <div className="app">
      <header className="app-header">PyLand</header>
      <div className="app-editor">
        <CodeEditor value={code} onChange={setCode} />
      </div>
    </div>
  )
}

export default App
