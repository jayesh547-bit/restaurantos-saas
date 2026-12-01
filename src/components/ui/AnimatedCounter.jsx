import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';

export const AnimatedCounter = ({
  value = 0,
  prefix = '',
  suffix = '',
  decimals = 0,
  duration = 0.9,
  className = '',
}) => {
  const numericValue = Number(value) || 0;
  const [displayValue, setDisplayValue] = useState(0);
  const tweenObj = useRef({ val: 0 });

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.to(tweenObj.current, {
        val: numericValue,
        duration,
        ease: 'power3.out',
        onUpdate: () => {
          setDisplayValue(tweenObj.current.val);
        },
      });
    });

    return () => ctx.revert();
  }, [numericValue, duration]);

  const formatted = displayValue.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });

  return (
    <span className={className}>
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
};

