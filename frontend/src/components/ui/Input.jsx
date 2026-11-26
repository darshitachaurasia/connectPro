import React, {useId} from 'react'
const Input = React.forwardRef(function Input({
    label,
    type = "text",
    className = "",
    ...props
}, ref) {
    const id = useId();
    return (
        <div className='w-full'>
            {label && (
                <label className="mb-1 block text-sm font-medium text-app-ink" htmlFor={id}>
                    {label}
                </label>
            )}
            <input
                type={type}
                className={`app-field ${className}`}
                ref={ref}
                {...props}
                id={id}
            />
        </div>
    );
});





export default Input
