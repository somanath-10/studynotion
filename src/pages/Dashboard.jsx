import React, { useState } from 'react'
import { useSelector } from 'react-redux'
import { Outlet } from 'react-router-dom';
import Sidebar from '../components/core/Dashboard/Sidebar';

function Dashboard() {
    const {loading:authloading} = useSelector((state)=>state.auth);
    const {loading:profileloading, user} = useSelector((state)=>state.profile);
    const [menuOpen, setMenuOpen] = useState(false);
    

    if(profileloading||authloading){
        return(<div role="status" className="mt-10 text-richblack-25">
            Loading...
        </div>
        )
    }
    if (!user) return <p role="alert" className="mt-10 text-center text-richblack-25">Could not load your profile. Refresh to try again.</p>;

  return (
    <div className="relative flex min-h-[calc(100vh-3.5rem)] flex-col md:flex-row">
      <button type="button" aria-expanded={menuOpen} aria-controls="dashboard-menu" className="blackButton m-3 self-start md:hidden"
        onClick={() => setMenuOpen((open) => !open)}>Dashboard menu</button>
      <div id="dashboard-menu" className={(menuOpen ? "block" : "hidden") + " md:flex"} onClick={(event) => {
        if (event.target.closest("a")) setMenuOpen(false)
      }}>
        <Sidebar />
      </div>
      <div className="h-[calc(100vh-3.5rem)] flex-1 overflow-auto">
        <div className="mx-auto w-11/12 max-w-[1000px] py-10">
          <Outlet />
        </div>
      </div>
    </div>
  )
}

export default Dashboard
